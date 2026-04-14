const { prisma } = require("../../../config/database");
const AlgorithmModeration = require("../../../services/algorithms.content-scorer.service");
const TeamAssigner = require("../../../services/team-manager.service");

class ModerationService {
    constructor() {
        this.algorithms = new AlgorithmModeration();
        this.teamAssigner = new TeamAssigner();
    }

    async processAdCreation(adData, searchText, userId) {
        try {
            console.log('🔍 Début modération algorithmique...');

            // ✅ ÉTAPE 1: Modération Algorithmique
            const algoResult = await this.algorithms.analyzeAd(adData);
            console.log('📊 Résultat algorithmique:', algoResult.status, 'Score:', algoResult.riskScore);

            // Cas 1: Contenu clairement acceptable → Approuvé auto
            if (algoResult.status === 'APPROVED') {
                console.log('✅ Annonce approuvée automatiquement');
                return await this.finalizeAd(adData, searchText, 'APPROVED', null, algoResult);
            }

            // Cas 2: Contenu clairement rejeté → Rejeté auto
            if (algoResult.status === 'REJECTED') {
                console.log('❌ Annonce rejetée automatiquement');
                return await this.finalizeAd(adData, searchText, 'REJECTED', algoResult.reasons, algoResult);
            }

            // Cas 3: Contenu ambigu → En attente modération humaine
            if (algoResult.status === 'PENDING') {
                console.log('⏳ Envoi en modération humaine');
                return await this.sendToHumanModeration(adData, searchText, algoResult);
            }

        } catch (error) {
            console.error('❌ Erreur modération:', error);
            // En cas d'erreur, on met en attente par défaut
            return await this.sendToHumanModeration(adData, searchText, {
                riskScore: 0.5,
                flags: ['MODERATION_ERROR'],
                priority: 'MEDIUM'
            });
        }
    }

    async sendToHumanModeration(adData, algoResult) {
        try {
            console.log('👥 Assignation à une équipe...');

            // ✅ Assigner à une équipe de modérateurs
            const teamAssignment = await this.teamAssigner.assignToTeam(adData, algoResult);
            console.log('✅ Équipe assignée:', teamAssignment.teamName);

            // Créer l'annonce avec statut "en attente"
            const pendingAd = await this.createPendingAd(adData, searchText, {
                moderationStatus: 'PENDING',
                riskScore: algoResult.riskScore,
                flags: algoResult.flags,
                teamId: teamAssignment.teamId,
                priority: algoResult.priority || 'MEDIUM'
            });

            return pendingAd;
        } catch (error) {
            console.error('❌ Erreur envoi modération humaine:', error);
            throw error;
        }
    }

    async finalizeAd(adData, searchText, status, reasons = [], algoResult = {}) {
        try {
            console.log('💾 Finalisation annonce, statut:', status);

            const ad = await prisma.ad.create({
                data: {
                    authorId: adData.authorId,
                    details: adData.details,
                    categoryId: adData.categoryId, // ⬅️ CORRIGÉ: utiliser categoryId
                    subcategory: adData.subcategory,
                    location: adData.location || {},
                    visibility: adData.audience,
                    searchText: searchText,
                    status: status === 'APPROVED' ? 'ACTIVE' : 'REJECTED',
                    isActive: status === 'APPROVED' ? true : false,
                    moderatedAt: new Date(),
                    riskScore: algoResult.riskScore,
                    moderationFlags: algoResult.flags || [],
                    moderation: {
                        create: {
                            status: status === 'APPROVED' ? 'APPROVED' : 'REJECTED'
                        }
                    },
                    images: {
                        create: (adData.images || []).map((img, index) => ({
                            userId: adData.authorId,
                            originalUrl: img.originalUrl,
                            largeUrl: img.largeUrl || img.originalUrl,
                            mediumUrl: img.mediumUrl || img.originalUrl,
                            smallUrl: img.smallUrl || img.originalUrl,
                            thumbnailUrl: img.thumbnailUrl || img.originalUrl,
                            fileSize: img.fileSize || 0,
                            mimeType: img.mimeType || 'image/jpeg',
                            dimensions: img.dimensions || '0x0',
                            order: img.order || index,
                            isMain: img.isMain || (index === 0)
                        }))
                    }
                },
                include: {
                    category: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                        }
                    },
                    images: {
                        orderBy: { order: 'asc' }
                    },
                    author: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            avatar: true
                        }
                    }
                }
            });

            return {
                status,
                ad,
                reasons
            };
        } catch (error) {
            console.error('❌ Erreur finalisation annonce:', error);
            throw error;
        }
    }

    // ✅ CORRIGÉ: Enlever "static"
    async createPendingAd(adData, moderationData) {
        try {
            console.log('💾 Création annonce en attente...');

            const ad = await prisma.ad.create({
                data: {
                    authorId: adData.authorId,
                    details: adData.details,
                    categoryId: adData.categoryId, // ⬅️ CORRIGÉ: utiliser categoryId
                    subcategory: adData.subcategory,
                    location: adData.location || {},
                    visibility: adData.audience,
                    status: 'PENDING',
                    isActive: false,
                    riskScore: moderationData.riskScore,
                    moderationFlags: moderationData.flags,
                    moderation: {
                        create: {
                            status: 'PENDING',
                            teamId: moderationData.teamId,
                            priority: moderationData.priority,
                        }
                    },
                    images: {
                        create: (adData.images || []).map((img, index) => ({
                            userId: adData.authorId,
                            originalUrl: img.originalUrl,
                            largeUrl: img.largeUrl || img.originalUrl,
                            mediumUrl: img.mediumUrl || img.originalUrl,
                            smallUrl: img.smallUrl || img.originalUrl,
                            thumbnailUrl: img.thumbnailUrl || img.originalUrl,
                            fileSize: img.fileSize || 0,
                            mimeType: img.mimeType || 'image/jpeg',
                            dimensions: img.dimensions || '0x0',
                            order: img.order || index,
                            isMain: img.isMain || (index === 0)
                        }))
                    }
                },
                include: {
                    category: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                        }
                    },
                    images: {
                        orderBy: { order: 'asc' }
                    },
                    author: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            avatar: true
                        }
                    }
                }
            });

            return {
                status: 'PENDING',
                ad,
                estimatedWaitTime: '1-24 heures'
            };
        } catch (error) {
            console.error('❌ Erreur création annonce en attente:', error);
            throw error;
        }
    }
}

module.exports = ModerationService;