const { prisma } = require("../config/database");

class AlgorithmModeration {
    async analyzeAd(adData) {
        const checks = await Promise.allSettled([
            this.checkSpam(adData),
            this.checkContentQuality(adData),
            this.checkImages(adData.images),
            this.checkUserReputation(adData.authorId),
            this.checkLocationConsistency(adData)
        ]);

        const results = checks.map(check =>
            check.status === 'fulfilled' ? check.value : this.getDefaultCheckResult()
        );

        return this.compileResults(results, adData);
    }

    getDefaultCheckResult() {
        return {
            score: 0.5,
            flags: ['check_failed'],
            details: {}
        };
    }

    async checkSpam(adData) {
        const spamIndicators = [];
        let spamScore = 0;

        const title = (adData?.details?.title || '').toLowerCase();
        const description = (adData?.details?.description || '').toLowerCase();

        // 🔍 Mots-clés spam
        const spamKeywords = [
            'gratuit', 'urgence', '!!!', '$$$', 'cliquez ici',
            'offre limitée', 'prix fou', 'incroyable'
        ];

        spamKeywords.forEach(keyword => {
            if (title.includes(keyword) || description.includes(keyword)) {
                spamIndicators.push(`keyword_${keyword}`);
                spamScore += 0.15;
            }
        });

        // 🔍 Contacts externes
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        const emailsRegex = /[\w._%+-]+@[\w.-]+\.[a-zA-Z]{2,}/g;

        if (urlRegex.test(title + description)) {
            spamIndicators.push('external_links');
            spamScore += 0.25;
        }

        if (emailsRegex.test(description)) {
            spamIndicators.push('external_emails');
            spamScore += 0.2;
        }

        // 🔍 Ponctuation excessive
        const exclamationCount = (description.match(/!/g) || []).length;
        if (exclamationCount > 3) {
            spamIndicators.push('excessive_punctuation');
            spamScore += 0.1 * Math.min(exclamationCount, 10);
        }

        // 🔍 Majuscules excessives
        const upperCaseRatio = (title.replace(/[^A-Z]/g, '').length / title.length) || 0;
        if (upperCaseRatio > 0.5) {
            spamIndicators.push('excessive_caps');
            spamScore += 0.2;
        }

        spamScore = Math.min(spamScore, 1.0);

        return {
            spamScore,
            spamIndicators,
            details: {
                keywordsFound: spamIndicators.length,
                exclamationCount
            }
        };
    }

    async checkContentQuality(adData) {
        let qualityScore = 1.0;
        const flags = [];
        const details = {};

        const { title = '', description = '' } = adData.details || {};

        details.titleLength = title.length;
        details.descriptionLength = description.length;

        // 📝 Validation titre
        if (title.length < 5) {
            qualityScore -= 0.3;
            flags.push('title_too_short');
        } else if (title.length > 80) {
            qualityScore -= 0.1;
            flags.push('title_too_long');
        }

        // 📝 Validation description
        if (description.length < 20) {
            qualityScore -= 0.4;
            flags.push('description_too_short');
        } else if (description.length > 2000) {
            qualityScore -= 0.1;
            flags.push('description_too_long');
        }

        // 📝 Lisibilité
        const wordCount = description.split(/\s+/).filter(word => word.length > 0).length;
        details.wordCount = wordCount;

        if (wordCount < 10) {
            qualityScore -= 0.3;
            flags.push('low_word_count');
        }

        // 📝 Structure
        const paragraphCount = (description.match(/\n\s*\n/g) || []).length + 1;
        if (paragraphCount === 1 && wordCount > 50) {
            qualityScore -= 0.1;
            flags.push('no_paragraphs');
        }

        qualityScore = Math.max(0, Math.min(1, qualityScore));

        return {
            qualityScore,
            flags,
            details
        };
    }

    async checkImages(images) {
        if (!images || !Array.isArray(images) || images.length === 0) {
            return {
                imageScore: 0.3,
                flags: ['no_images'],
                details: { totalImages: 0 }
            };
        }

        let imageScore = 1.0;
        const flags = [];
        const details = {
            totalImages: images.length,
            largeImages: 0,
            lowResImages: 0
        };

        // 🖼️ Analyse de chaque image
        images.forEach((img, index) => {
            // Taille fichier
            if (img.fileSize > 10 * 1024 * 1024) {
                flags.push(`image_${index}_too_large`);
                details.largeImages++;
                imageScore -= 0.1;
            }

            // Résolution
            if (img.dimensions) {
                const [width, height] = img.dimensions.split('x').map(Number);
                if (width < 300 || height < 300) {
                    flags.push(`image_${index}_low_resolution`);
                    details.lowResImages++;
                    imageScore -= 0.15;
                }
            }

            // Format (basé sur l'URL ou type MIME)
            if (img.originalUrl && !img.originalUrl.match(/\.(jpg|jpeg|png|webp)$/i)) {
                flags.push(`image_${index}_unsupported_format`);
                imageScore -= 0.05;
            }
        });

        // 🖼️ Bonus pour multiple images
        if (images.length >= 3) {
            imageScore += 0.1;
            flags.push('multiple_images_positive');
        }

        imageScore = Math.max(0, Math.min(1, imageScore));

        return {
            imageScore,
            flags,
            details
        };
    }

    async checkUserReputation(userId) {
        try {
            const userAds = await prisma.ad.findMany({
                where: { authorId: userId },
                select: {
                    status: true,
                    createdAt: true
                }
            });

            const totalAds = userAds.length;
            const rejectedAds = userAds.filter(ad => ad.status === 'REJECTED').length;
            const recentAds = userAds.filter(ad => {
                const adDate = new Date(ad.createdAt);
                const monthAgo = new Date();
                monthAgo.setMonth(monthAgo.getMonth() - 1);
                return adDate > monthAgo;
            }).length;

            let reputationScore = 1.0;
            const flags = [];
            const details = {
                totalAds,
                rejectedAds,
                recentAds,
                rejectionRate: totalAds > 0 ? (rejectedAds / totalAds) : 0
            };

            if (totalAds > 0) {
                const rejectionRate = details.rejectionRate;

                if (rejectionRate > 0.5) {
                    reputationScore = 0.3;
                    flags.push('high_rejection_rate');
                } else if (rejectionRate > 0.2) {
                    reputationScore = 0.7;
                    flags.push('medium_rejection_rate');
                }

                // 📊 Activité récente
                if (recentAds > 10) {
                    flags.push('high_recent_activity');
                    reputationScore -= 0.1;
                }
            } else {
                flags.push('new_user');
                // Nouveaux utilisateurs ont un score neutre
                reputationScore = 0.8;
            }

            reputationScore = Math.max(0, Math.min(1, reputationScore));

            return {
                reputationScore,
                flags,
                details
            };

        } catch (error) {
            console.error('Erreur vérification réputation:', error);
            return this.getDefaultCheckResult();
        }
    }

    async checkLocationConsistency(adData) {
        let locationScore = 1.0;
        const flags = [];
        const details = {
            userLocation: null,
            adLocation: adData.location,
            matches: {}
        };

        try {
            // Récupération données utilisateur
            const user = await prisma.user.findUnique({
                where: { id: adData.authorId },
                select: {
                    address: {
                        select: {
                            country: true,
                            city: true,
                            postalCode: true
                        }
                    }
                }
            });

            if (!user || !user.address || user.address.length === 0) {
                flags.push('no_user_location_data');
                locationScore = 0.5;
                return { locationScore, flags, details };
            }

            const userAddress = user.address[0];
            details.userLocation = userAddress;

            // 🔍 Vérifications de cohérence
            if (userAddress.city && adData.location?.city) {
                const cityMatch = userAddress.city.toLowerCase() === adData.location.city.toLowerCase();
                details.matches.city = cityMatch;

                if (cityMatch) {
                    locationScore += 0.2;
                    flags.push('city_match');
                } else {
                    locationScore -= 0.3;
                    flags.push('city_mismatch');
                }
            } else {
                flags.push('missing_city_data');
                locationScore -= 0.1;
            }

            if (userAddress.country && adData.location?.country) {
                const countryMatch = userAddress.country.toLowerCase() === adData.location.country.toLowerCase();
                details.matches.country = countryMatch;

                if (countryMatch) {
                    locationScore += 0.1;
                    flags.push('country_match');
                } else {
                    locationScore -= 0.5;
                    flags.push('country_mismatch');
                    flags.push('suspicious_country_change');
                }
            } else {
                flags.push('missing_country_data');
                locationScore -= 0.2;
            }

            // 🔍 Vérification code postal si disponible
            if (userAddress.postalCode && adData.location?.postalCode) {
                const postalMatch = userAddress.postalCode === adData.location.postalCode;
                details.matches.postalCode = postalMatch;

                if (postalMatch) {
                    locationScore += 0.15;
                    flags.push('postal_code_match');
                } else {
                    locationScore -= 0.2;
                    flags.push('postal_code_mismatch');
                }
            }

            // 🔍 Cohérence globale
            const matchCount = Object.values(details.matches).filter(Boolean).length;
            const totalChecks = Object.keys(details.matches).length;

            if (totalChecks > 0) {
                const consistencyRatio = matchCount / totalChecks;
                details.consistencyRatio = consistencyRatio;

                if (consistencyRatio < 0.5) {
                    flags.push('low_location_consistency');
                    locationScore -= 0.2;
                }
            }

            locationScore = Math.max(0, Math.min(1, locationScore));

        } catch (error) {
            console.error('Erreur vérification localisation:', error);
            flags.push('location_check_error');
            locationScore = 0.5;
        }

        return {
            locationScore,
            flags,
            details
        };
    }

    async compileResults(results, adData) {
        const [
            spamResult,
            qualityResult,
            imageResult,
            reputationResult,
            locationResult
        ] = results;

        // 🎯 Calcul du score de risque avec poids
        const weights = {
            spam: 0.35,
            quality: 0.25,
            images: 0.15,
            reputation: 0.1,
            location: 0.15
        };

        const riskScore = (
            (spamResult.spamScore || 0) * weights.spam +
            (1 - (qualityResult.qualityScore || 0)) * weights.quality +
            (1 - (imageResult.imageScore || 0)) * weights.images +
            (1 - (reputationResult.reputationScore || 0)) * weights.reputation +
            (1 - (locationResult.locationScore || 0)) * weights.location
        );

        // 🚩 Compilation des flags
        const allFlags = [
            ...(spamResult.spamIndicators || []),
            ...(qualityResult.flags || []),
            ...(imageResult.flags || []),
            ...(reputationResult.flags || []),
            ...(locationResult.flags || [])
        ];

        // 📊 Décision de modération
        let status, reasons = [], priority = 'LOW';

        if (riskScore < 0.2) {
            status = 'APPROVED';
            reasons.push('Contenu conforme aux standards');
        } else if (riskScore > 0.8) {
            status = 'REJECTED';
            reasons.push('Risque élevé détecté automatiquement');

            // Raisons spécifiques
            if (spamResult.spamScore > 0.7) reasons.push('Éléments spam détectés');
            if (qualityResult.qualityScore < 0.3) reasons.push('Qualité de contenu insuffisante');
            if (locationResult.flags?.includes('suspicious_country_change')) {
                reasons.push('Incohérence géographique suspecte');
            }
        } else {
            status = 'PENDING';
            if (riskScore > 0.6) {
                priority = 'HIGH';
                reasons.push('Nécessite une revue manuelle urgente');
            } else {
                priority = 'MEDIUM';
                reasons.push('Nécessite une revue manuelle');
            }
        }

        return {
            status,
            riskScore: Math.round(riskScore * 100) / 100,
            flags: allFlags,
            reasons,
            priority,
            details: {
                spam: spamResult,
                quality: qualityResult,
                images: imageResult,
                reputation: reputationResult,
                location: locationResult
            },
            summary: {
                totalFlags: allFlags.length,
                criticalFlags: allFlags.filter(f => f.includes('suspicious') || f.includes('mismatch')).length,
                checkScores: {
                    spam: Math.round((spamResult.spamScore || 0) * 100),
                    quality: Math.round((qualityResult.qualityScore || 0) * 100),
                    images: Math.round((imageResult.imageScore || 0) * 100),
                    reputation: Math.round((reputationResult.reputationScore || 0) * 100),
                    location: Math.round((locationResult.locationScore || 0) * 100)
                }
            }
        };
    }
}

module.exports = AlgorithmModeration;