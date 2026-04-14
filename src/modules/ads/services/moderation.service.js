const { prisma } = require("../../../config/database");
const AlgorithmModeration = require("./algorithms.moderation.service");
const TeamAssigner = require("./team-manager.service");

class ModerationService {
    constructor() {
        this.algorithm = AlgorithmModeration;
        this.teamAssigner = TeamAssigner;
    }

    async process(adData, searchText, userId) {
        try {
            console.log('🔍 Début modération...');
            const algoResult = await this.algorithm.analyze(adData, userId);
            console.log('📊 Résultat algo:', algoResult.status, 'score:', algoResult.riskScore);

            switch (algoResult.status) {
                case 'APPROVED':
                    return await this._finalize(adData, searchText, 'APPROVED', [], algoResult);
                case 'REJECTED':
                    return await this._finalize(adData, searchText, 'REJECTED', algoResult.reasons, algoResult);
                default:
                    return await this._sendToHuman(adData, searchText, algoResult);
            }
        } catch (error) {
            console.error('❌ Erreur modération:', error);
            // Fallback vers modération humaine
            return await this._sendToHuman(adData, searchText, {
                riskScore: 0.5,
                flags: ['MODERATION_ERROR'],
                priority: 'MEDIUM',
                reasons: ['Erreur technique, modération manuelle requise']
            });
        }
    }

    async _sendToHuman(adData, searchText, algoResult) {
        const teamAssignment = await this.teamAssigner.assign(adData, algoResult);
        return await this._createPending(adData, searchText, {
            riskScore: algoResult.riskScore,
            flags: algoResult.flags || [],
            teamId: teamAssignment.teamId,
            priority: algoResult.priority || 'MEDIUM'
        });
    }

    async _finalize(adData, searchText, status, reasons, algoResult) {
        console.log('📍 Location reçue:', JSON.stringify(adData.location));
        const isApproved = status === 'APPROVED';
        const ad = await prisma.ad.create({
            data: {
                user: { connect: { id: adData.userId } },
                details: adData.details,
                category: { connect: { id: adData.categoryId } },
                ...(adData.storeId && { store: { connect: { id: adData.storeId } } }),
                subcategory: adData.subcategory,
                location: adData.location,
                searchText,
                status: isApproved ? 'ACTIVE' : 'REJECTED',
                isActive: isApproved,
                publishedAt: isApproved ? new Date() : null,
                expiresAt: isApproved ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) : null,
                // moderationReason: !isApproved ? reasons.join(', ') : null,
                images: {
                    create: (adData.images || []).map((img, idx) => ({
                        url: img.url || img.originalUrl,
                        publicId: img.publicId,
                        order: idx,
                        isPrimary: idx === 0
                    }))
                },
                moderation: {
                    create: {
                        status: status,
                        riskScore: algoResult.riskScore,
                        flags: algoResult.flags || [],
                        notes: reasons.join(', ')
                    }
                }
            },
            include: {
                category: true,
                images: { orderBy: { order: 'asc' } },
                user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
                moderation: true
            }
        });

        if (isApproved) {
            // Notification optionnelle
        }

        return { status, ad, reasons };
    }

    async _createPending(adData, searchText, moderationData) {
        const ad = await prisma.ad.create({
            data: {
                user: { connect: { id: adData.userId } },
                details: adData.details,
                category: { connect: { id: adData.categoryId } },
                ...(adData.storeId && { store: { connect: { id: adData.storeId } } }),
                subcategory: adData.subcategory,
                searchText,
                status: 'PENDING',
                images: {
                    create: (adData.images || []).map((img, idx) => ({
                        url: img.url || img.originalUrl,
                        publicId: img.publicId,
                        order: idx,
                        isPrimary: idx === 0
                    }))
                },
                moderation: {
                    create: {
                        status: 'PENDING',
                        teamId: moderationData.teamId,
                        priority: moderationData.priority,
                        riskScore: moderationData.riskScore,
                        flags: moderationData.flags
                    }
                }
            },
            include: {
                category: { select: { id: true, name: true, slug: true } },
                images: { orderBy: { order: 'asc' } },
                user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
                moderation: true
            }
        });

        return {
            status: 'PENDING',
            ad,
            estimatedWaitTime: '1-24 heures'
        };
    }
}

module.exports = new ModerationService();