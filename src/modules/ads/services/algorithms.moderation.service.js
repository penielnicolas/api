const { prisma } = require("../../../config/database");

// Poids configurables
const WEIGHTS = {
    spam: 0.35,
    quality: 0.25,
    images: 0.15,
    reputation: 0.1,
    location: 0.15
};

// Seuils
const THRESHOLDS = {
    APPROVED_MAX: 0.2,
    REJECTED_MIN: 0.8,
    HIGH_PRIORITY_MIN: 0.6
};

class AlgorithmModeration {
    async analyze(adData, userId) {
        const checks = await Promise.allSettled([
            this.checkSpam(adData),
            this.checkContentQuality(adData),
            this.checkImages(adData.images),
            this.checkUserReputation(userId),
            this.checkLocationConsistency(adData, userId)
        ]);

        const results = checks.map(check =>
            check.status === 'fulfilled' ? check.value : this._getDefaultCheckResult()
        );

        return this._compileResults(results, adData);
    }

    _getDefaultCheckResult() {
        return {
            score: 0.5,
            flags: ['check_failed'],
            details: {}
        };
    }

    async checkSpam(adData) {
        const title = (adData?.details?.title || '').toLowerCase();
        const description = (adData?.details?.description || '').toLowerCase();
        const spamKeywords = ['gratuit', 'urgence', '!!!', '$$$', 'cliquez ici', 'offre limitée', 'prix fou', 'incroyable'];
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        const emailsRegex = /[\w._%+-]+@[\w.-]+\.[a-zA-Z]{2,}/g;

        let spamScore = 0;
        const flags = [];

        spamKeywords.forEach(keyword => {
            if (title.includes(keyword) || description.includes(keyword)) {
                flags.push(`keyword_${keyword}`);
                spamScore += 0.15;
            }
        });

        if (urlRegex.test(title + description)) {
            flags.push('external_links');
            spamScore += 0.25;
        }
        if (emailsRegex.test(description)) {
            flags.push('external_emails');
            spamScore += 0.2;
        }

        const exclamationCount = (description.match(/!/g) || []).length;
        if (exclamationCount > 3) {
            flags.push('excessive_punctuation');
            spamScore += 0.1 * Math.min(exclamationCount, 10);
        }

        const upperCaseRatio = (title.replace(/[^A-Z]/g, '').length / title.length) || 0;
        if (upperCaseRatio > 0.5) {
            flags.push('excessive_caps');
            spamScore += 0.2;
        }

        return {
            score: Math.min(spamScore, 1),
            flags,
            details: { exclamationCount }
        };
    }

    async checkContentQuality(adData) {
        const { title = '', description = '' } = adData.details || {};
        let qualityScore = 1.0;
        const flags = [];

        if (title.length < 5) { qualityScore -= 0.3; flags.push('title_too_short'); }
        else if (title.length > 80) { qualityScore -= 0.1; flags.push('title_too_long'); }

        if (description.length < 20) { qualityScore -= 0.4; flags.push('description_too_short'); }
        else if (description.length > 2000) { qualityScore -= 0.1; flags.push('description_too_long'); }

        const wordCount = description.split(/\s+/).filter(Boolean).length;
        if (wordCount < 10) { qualityScore -= 0.3; flags.push('low_word_count'); }

        const paragraphCount = (description.match(/\n\s*\n/g) || []).length + 1;
        if (paragraphCount === 1 && wordCount > 50) {
            qualityScore -= 0.1;
            flags.push('no_paragraphs');
        }

        return {
            score: Math.max(0, Math.min(1, qualityScore)),
            flags,
            details: { titleLength: title.length, descriptionLength: description.length, wordCount }
        };
    }

    async checkImages(images) {
        if (!images?.length) {
            return { score: 0.3, flags: ['no_images'], details: { totalImages: 0 } };
        }

        let imageScore = 1.0;
        const flags = [];
        const details = { totalImages: images.length, largeImages: 0, lowResImages: 0 };

        images.forEach((img, idx) => {
            if (img.fileSize > 10 * 1024 * 1024) {
                flags.push(`image_${idx}_too_large`);
                details.largeImages++;
                imageScore -= 0.1;
            }
            if (img.dimensions) {
                const [w, h] = img.dimensions.split('x').map(Number);
                if (w < 300 || h < 300) {
                    flags.push(`image_${idx}_low_resolution`);
                    details.lowResImages++;
                    imageScore -= 0.15;
                }
            }
            if (img.url && !img.url.match(/\.(jpg|jpeg|png|webp)$/i)) {
                flags.push(`image_${idx}_unsupported_format`);
                imageScore -= 0.05;
            }
        });

        if (images.length >= 3) {
            imageScore += 0.1;
            flags.push('multiple_images_positive');
        }

        return {
            score: Math.max(0, Math.min(1, imageScore)),
            flags,
            details
        };
    }

    async checkUserReputation(userId) {
        try {
            const userAds = await prisma.ad.findMany({
                where: { userId },
                select: { status: true, createdAt: true }
            });

            const totalAds = userAds.length;
            const rejectedAds = userAds.filter(ad => ad.status === 'REJECTED').length;
            const recentAds = userAds.filter(ad => {
                const monthAgo = new Date();
                monthAgo.setMonth(monthAgo.getMonth() - 1);
                return new Date(ad.createdAt) > monthAgo;
            }).length;

            let reputationScore = 1.0;
            const flags = [];
            const rejectionRate = totalAds ? rejectedAds / totalAds : 0;

            if (totalAds > 0) {
                if (rejectionRate > 0.5) {
                    reputationScore = 0.3;
                    flags.push('high_rejection_rate');
                } else if (rejectionRate > 0.2) {
                    reputationScore = 0.7;
                    flags.push('medium_rejection_rate');
                }
                if (recentAds > 10) {
                    flags.push('high_recent_activity');
                    reputationScore -= 0.1;
                }
            } else {
                flags.push('new_user');
                reputationScore = 0.8;
            }

            return {
                score: Math.max(0, Math.min(1, reputationScore)),
                flags,
                details: { totalAds, rejectedAds, recentAds, rejectionRate }
            };
        } catch (error) {
            console.error('Erreur checkUserReputation:', error);
            return this._getDefaultCheckResult();
        }
    }

    async checkLocationConsistency(adData, userId) {
        let locationScore = 1.0;
        const flags = [];
        const details = { matches: {} };

        try {
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { address: { select: { country: true, city: true, postalCode: true } } }
            });

            if (!user?.address?.length) {
                flags.push('no_user_location_data');
                return { score: 0.5, flags, details };
            }

            const userAddr = user.address[0];
            const adLoc = adData.location || {};

            if (userAddr.city && adLoc.city) {
                const match = userAddr.city.toLowerCase() === adLoc.city.toLowerCase();
                details.matches.city = match;
                if (match) { locationScore += 0.2; flags.push('city_match'); }
                else { locationScore -= 0.3; flags.push('city_mismatch'); }
            } else {
                flags.push('missing_city_data');
                locationScore -= 0.1;
            }

            if (userAddr.country && adLoc.country) {
                const match = userAddr.country.toLowerCase() === adLoc.country.toLowerCase();
                details.matches.country = match;
                if (match) { locationScore += 0.1; flags.push('country_match'); }
                else { locationScore -= 0.5; flags.push('country_mismatch', 'suspicious_country_change'); }
            } else {
                flags.push('missing_country_data');
                locationScore -= 0.2;
            }

            if (userAddr.postalCode && adLoc.postalCode) {
                const match = userAddr.postalCode === adLoc.postalCode;
                details.matches.postalCode = match;
                if (match) { locationScore += 0.15; flags.push('postal_code_match'); }
                else { locationScore -= 0.2; flags.push('postal_code_mismatch'); }
            }

            locationScore = Math.max(0, Math.min(1, locationScore));
        } catch (error) {
            console.error('Erreur checkLocationConsistency:', error);
            flags.push('location_check_error');
            locationScore = 0.5;
        }

        return { score: locationScore, flags, details };
    }

    _compileResults(results, adData) {
        const [spam, quality, images, reputation, location] = results;

        const riskScore = (
            (spam.score || 0) * WEIGHTS.spam +
            (1 - (quality.score || 0)) * WEIGHTS.quality +
            (1 - (images.score || 0)) * WEIGHTS.images +
            (1 - (reputation.score || 0)) * WEIGHTS.reputation +
            (1 - (location.score || 0)) * WEIGHTS.location
        );

        const allFlags = [
            ...(spam.flags || []),
            ...(quality.flags || []),
            ...(images.flags || []),
            ...(reputation.flags || []),
            ...(location.flags || [])
        ];

        let status, reasons = [], priority = 'LOW';

        if (riskScore < THRESHOLDS.APPROVED_MAX) {
            status = 'APPROVED';
            reasons.push('Contenu conforme');
        } else if (riskScore > THRESHOLDS.REJECTED_MIN) {
            status = 'REJECTED';
            reasons.push('Risque élevé');
            if (spam.score > 0.7) reasons.push('Spam détecté');
            if (quality.score < 0.3) reasons.push('Qualité insuffisante');
            if (location.flags?.includes('suspicious_country_change')) reasons.push('Incohérence géographique');
        } else {
            status = 'PENDING';
            if (riskScore > THRESHOLDS.HIGH_PRIORITY_MIN) {
                priority = 'HIGH';
                reasons.push('Revue manuelle urgente');
            } else {
                priority = 'MEDIUM';
                reasons.push('Revue manuelle');
            }
        }

        return {
            status,
            riskScore: Math.round(riskScore * 100) / 100,
            flags: allFlags,
            reasons,
            priority,
            details: { spam, quality, images, reputation, location },
            summary: {
                totalFlags: allFlags.length,
                criticalFlags: allFlags.filter(f => f.includes('suspicious') || f.includes('mismatch')).length
            }
        };
    }
}

module.exports = new AlgorithmModeration();