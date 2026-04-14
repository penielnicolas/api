const { prisma } = require("../../../config/database");
const { hashPassword } = require("../../../utils/jwt");
const emailService = require("../../auth/services/email.service");
const userActivityService = require("../../auth/services/user.service");

// ─── Poids des événements pour le score d'intérêt ────────────
// Plus le signal est intentionnel, plus il pèse lourd.
const EVENT_WEIGHTS = {
    VIEW: 0.1,
    CLICK: 0.3,
    LIKE: 1.0,
    LOVE: 1.2,
    UNLIKE: -0.8,  // Rétrogradation si unlike
    COMMENT: 1.5,
    REPOST: 2.0,
    SHARE: 1.5,
    SAVE: 1.5,
    MESSAGE: 3.0,
    PURCHASE: 5.0,
    SEARCH_CLICK: 0.5,
    PROFILE_VIEW: 0.4,
    FOLLOW: 2.5,
    UNFOLLOW: -1.0,
}

// ─── Poids des événements pour le feedScore de l'annonce ─────
const AD_SCORE_WEIGHTS = {
    VIEW: 0.1,
    CLICK: 0.5,
    LIKE: 2.0,
    LOVE: 2.5,
    COMMENT: 3.0,
    REPOST: 5.0,
    SAVE: 2.0,
    SHARE: 3.0,
    MESSAGE: 4.0,
    PURCHASE: 10.0,
}

class UserService {
    async getUser(userId) {
        const user = await prisma.user.findUnique({
            where: {
                id: userId,
                isActive: true,
                // status: 'ACTIVE'
            },
            include: {

            }
        });

        return user;
    };

    async saveUserAddress(userId, addressData) {
        const { type, street, city, country, label, isDefault = false } = addressData;

        // Vérifier que l'utilisateur existe
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                password: true,
                firstName: true,
                lastName: true,
                avatar: true,
                address: true,
            }
        });

        if (!user) {
            throw new Error('Utilisateur non trouvé');
        }

        try {
            // ✅ Si isDefault=true, désactiver les autres adresses par défaut
            if (isDefault) {
                await prisma.userAddress.updateMany({
                    where: {
                        userId: userId,
                        isDefault: true
                    },
                    data: {
                        isDefault: false
                    }
                });
            }

            // ✅ Vérifier si une adresse de ce type existe déjà
            const existingAddress = await prisma.userAddress.findFirst({
                where: {
                    userId: userId,
                    type: type
                }
            });

            let savedAddress;

            if (existingAddress) {
                // ✅ Mettre à jour l'adresse existante
                savedAddress = await prisma.userAddress.update({
                    where: { id: existingAddress.id },
                    data: {
                        // ✅ ESSAYEZ CES CHAMPS ALTERNATIFS :
                        street: street,        // Essayez 'street'
                        addressLine: street,   // Ou 'addressLine' 
                        fullAddress: street,   // Ou 'fullAddress'
                        city: city,
                        country: country,
                        label: label,
                        isDefault: isDefault,
                        updatedAt: new Date()
                    }
                });
            } else {
                // ✅ Créer une nouvelle adresse avec champs alternatifs
                savedAddress = await prisma.userAddress.create({
                    data: {
                        userId: userId,
                        type: type,
                        // ✅ ESSAYEZ CES CHAMPS ALTERNATIFS :
                        street: street,        // Essayez 'street'
                        addressLine: street,   // Ou 'addressLine'
                        fullAddress: street,   // Ou 'fullAddress'
                        city: city,
                        country: country,
                        label: label,
                        isDefault: isDefault || user.address.length === 0
                    }
                });

            }

            await prisma.user.update({
                where: { id: user.id },
                data: {
                    city: city,
                    updatedAt: new Date()
                }
            });

            // ✅ Récupérer toutes les adresses de l'utilisateur
            const userAddresses = await prisma.userAddress.findMany({
                where: { userId: userId },
                orderBy: [
                    { isDefault: 'desc' },
                    { createdAt: 'desc' }
                ]
            });

            return {
                success: true,
                message: existingAddress ? 'Adresse mise à jour' : 'Adresse sauvegardée avec succès',
                data: {
                    address: savedAddress,
                    allAddresses: userAddresses,
                    user: user,
                }
            };

        } catch (error) {
            console.error('❌ Erreur détaillée sauvegarde adresse:', error);

            // ✅ Afficher plus de détails sur l'erreur
            if (error.meta) {
                console.error('Détails meta:', error.meta);
            }

            throw new Error('Erreur lors de la sauvegarde de l\'adresse');
        }
    };

    async updateUserName(userId, firstName, lastName) {
        // Vérifier que l'utilisateur existe
        const user = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!user) {
            throw new Error('Utilisateur non trouvé');
        }

        // Mettre à jour le nom de l'utilisateur
        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: {
                firstName: firstName,
                lastName: lastName,
                updatedAt: new Date()
            },
        });

        return updatedUser;
    };

    async updateUserEmail(userId, newEmail) {
        // Vérifier que l'utilisateur existe
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                emails: true
            }
        });

        if (!user) {
            throw new Error('Utilisateur non trouvé');
        }

        // Vérifier si l'email existe déjà pour un autre utilisateur
        const existingEmail = await prisma.email.findFirst({
            where: {
                email: newEmail,
                userId: { not: userId } // Exclure l'utilisateur actuel
            }
        });

        if (existingEmail) {
            throw new Error('Cet email est déjà utilisé par un autre utilisateur');
        }

        // Trouver l'email principal actuel
        const currentPrimaryEmail = user.emails.find(email => email.types.includes('PRIMARY'));

        // Démarrer une transaction pour mettre à jour les emails
        const result = await prisma.$transaction(async (tx) => {
            // Retirer le statut PRIMARY de l'ancien email
            if (currentPrimaryEmail) {
                await tx.email.update({
                    where: { id: currentPrimaryEmail.id },
                    data: {
                        types: currentPrimaryEmail.types.filter(type => type !== 'PRIMARY')
                    }
                });
            }

            // Vérifier si le nouvel email existe déjà pour cet utilisateur
            const existingUserEmail = await tx.email.findFirst({
                where: {
                    email: newEmail,
                    userId: userId
                }
            });

            let updatedEmail;

            if (existingUserEmail) {
                // Mettre à jour l'email existant en ajoutant PRIMARY
                updatedEmail = await tx.email.update({
                    where: { id: existingUserEmail.id },
                    data: {
                        types: { set: ['PRIMARY', ...existingUserEmail.types.filter(t => t !== 'PRIMARY')] },
                        verified: false, // Réinitialiser la vérification
                        updatedAt: new Date()
                    }
                });
            } else {
                // Créer un nouvel email avec le type PRIMARY
                updatedEmail = await tx.email.create({
                    data: {
                        userId: userId,
                        email: newEmail,
                        types: ['PRIMARY'],
                        verified: false,
                        createdAt: new Date(),
                        updatedAt: new Date()
                    }
                });
            }

            // Mettre à jour la date de modification de l'utilisateur
            const updatedUser = await tx.user.update({
                where: { id: userId },
                data: {
                    updatedAt: new Date()
                },
            });

            return { updatedUser, updatedEmail };
        });

        // Envoyer un email de vérification pour le nouvel email
        await emailService.sendVerificationToken(newEmail, user);

        return {
            updatedUser: result.updatedUser,
            updatedEmail: result.updatedEmail
        };
    };

    async updateUserPassword(userId, newPassword, req) {
        // Vérifier que l'utilisateur existe
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                password: true,
                firstName: true,
                lastName: true,
                avatar: true,
                emails: {
                    where: { types: { has: 'PRIMARY' } },
                    select: { email: true }
                }
            }
        });

        if (!user) {
            throw new Error('Utilisateur non trouvé');
        }

        // Vérifier le mot de passe actuel
        const isCurrentPasswordValid = await comparePassword(newPassword, user.password);
        if (!isCurrentPasswordValid) {
            throw new Error('Le mot de passe actuel est incorrect');
        }

        // Hacher le nouveau mot de passe
        const hashedPassword = await hashPassword(newPassword);

        // Démarrer une transaction pour toutes les opérations
        await prisma.$transaction(async (tx) => {
            // 1. Mettre à jour le mot de passe
            await tx.user.update({
                where: { id: userId },
                data: {
                    password: hashedPassword,
                    updatedAt: new Date()
                }
            });

            // 2. Invalider toutes les sessions existantes (sauf la current)
            await tx.session.deleteMany({
                where: {
                    userId,
                    id: { not: req.session.id } // Garder la session actuelle
                }
            });
        });

        await userActivityService.log(user.id, 'PASSWORD_CHANGED', "Mot de passe mis à jour", req);

        // Envoyer un email de notification
        const userEmail = user.emails[0]?.email;
        if (userEmail) {
            const sendToUser = {
                firstName: user.firstName,
                lastName: user.lastName,
                avatar: user.avatar,
                email: userEmail
            }
            await emailService.sendPasswordChangedEmail(sendToUser);
        }

        return { success: true, message: 'Mot de passe mis à jour avec succès' };
    };

    async userPreferences(userId) {
        const preferences = await prisma.userConsent.findUnique({
            where: { userId },
            select: {
                emailMarketing: true,
                smsMarketing: true,
                pushNotifications: true,
                personalizedAds: true,
                personalizedContent: true,
                dataSharingThirdParty: true,
                collectLocation: true,
                collectDeviceInfo: true,
                collectBehavioralData: true,
                collectTransactionData: true,
                updatedAt: true,
                consentVersion: true
            }
        });

        if (!preferences) {
            // Créer des préférences par défaut si elles n'existent pas
            const defaultPrefs = await this.createDefaultPreferences(userId);
            return {
                data: defaultPrefs,
                isDefault: true,
            }
        }

        return {
            data: preferences
        }
    };

    async createDefaultPreferences(userId) {
        const defaultPrefs = this.validatePreferences({});

        const created = await prisma.userConsent.create({
            data: {
                userId,
                ...defaultPrefs,
                acceptTerms: true,
                acceptPrivacyPolicy: true,
                consentVersion: '1.0',
                givenAt: new Date()
            }
        });

        return {
            emailMarketing: created.emailMarketing,
            smsMarketing: created.smsMarketing,
            pushNotifications: created.pushNotifications,
            personalizedAds: created.personalizedAds,
            personalizedContent: created.personalizedContent,
            dataSharingThirdParty: created.dataSharingThirdParty,
            collectLocation: created.collectLocation,
            collectDeviceInfo: created.collectDeviceInfo,
            collectBehavioralData: created.collectBehavioralData,
            collectTransactionData: created.collectTransactionData,
            updatedAt: created.updatedAt,
            consentVersion: created.consentVersion
        };
    };

    async updateUserPreferences(userId, preferences, req) {
        // Validation des données
        const validatedPrefs = await this.validatePreferences(preferences);

        // Mettre à jour ou créer les préférences
        const updatedPrefs = await prisma.userConsent.upsert({
            where: { userId },
            update: {
                ...validatedPrefs,
                updatedAt: new Date(),
                consentVersion: '1.0'
            },
            create: {
                userId,
                ...validatedPrefs,
                acceptTerms: true,
                acceptPrivacyPolicy: true,
                consentVersion: '1.0',
                givenAt: new Date()
            }
        });

        // Enregistrer dans l'historique
        await this.logPreferenceChange(userId, updatedPrefs, req);

        // Mettre à jour les segments utilisateur basés sur les nouvelles préférences
        await this.updateUserSegments(userId, validatedPrefs);

        return {
            emailMarketing: updatedPrefs.emailMarketing,
            smsMarketing: updatedPrefs.smsMarketing,
            pushNotifications: updatedPrefs.pushNotifications,
            personalizedAds: updatedPrefs.personalizedAds,
            personalizedContent: updatedPrefs.personalizedContent,
            dataSharingThirdParty: updatedPrefs.dataSharingThirdParty,
            collectLocation: updatedPrefs.collectLocation,
            collectDeviceInfo: updatedPrefs.collectDeviceInfo,
            collectBehavioralData: updatedPrefs.collectBehavioralData,
            collectTransactionData: updatedPrefs.collectTransactionData,
            updatedAt: updatedPrefs.updatedAt,
            consentVersion: updatedPrefs.consentVersion
        }
    };

    async validatePreferences(preferences) {
        const defaults = {
            emailMarketing: false,
            smsMarketing: false,
            pushNotifications: false,
            personalizedAds: false,
            personalizedContent: false,
            dataSharingThirdParty: false,
            collectLocation: false,
            collectDeviceInfo: true, // Toujours vrai, requis
            collectBehavioralData: false,
            collectTransactionData: false
        };

        // Valider chaque champ
        const validated = {};
        Object.keys(defaults).forEach(key => {
            if (typeof preferences[key] === 'boolean') {
                validated[key] = preferences[key];
            } else {
                validated[key] = defaults[key];
            }
        });

        // Logique de dépendance
        if (!validated.personalizedAds) {
            validated.collectLocation = false;
            validated.collectBehavioralData = false;
        }

        return validated;
    };

    async logPreferenceChange(userId, preferences, req) {
        const changes = [];
        const previous = await prisma.userConsent.findUnique({
            where: { userId },
            select: {
                emailMarketing: true,
                smsMarketing: true,
                pushNotifications: true,
                personalizedAds: true,
                personalizedContent: true,
                dataSharingThirdParty: true,
                collectLocation: true,
                collectBehavioralData: true,
                collectTransactionData: true
            }
        });

        if (previous) {
            Object.keys(previous).forEach(key => {
                if (previous[key] !== preferences[key]) {
                    changes.push({
                        changedField: key,
                        oldValue: String(previous[key]),
                        newValue: String(preferences[key])
                    });
                }
            });
        }

        if (changes.length > 0) {
            await prisma.consentHistory.createMany({
                data: changes.map(change => ({
                    consentId: preferences.id,
                    userId,
                    changedField: change.changedField,
                    oldValue: change.oldValue,
                    newValue: change.newValue,
                    changeReason: 'user_update',
                    ipAddress: req.ip,
                    userAgent: req.headers['user-agent']
                }))
            });
        }
    };

    async updateUserSegments(userId, preferences) {
        // Mettre à jour les segments utilisateur basés sur les préférences
        if (preferences.personalizedAds) {
            // Ajouter au segment "accepte_pub_personnalisee"
            await prisma.userSegment.upsert({
                where: {
                    userId_segmentId_segmentType: {
                        userId,
                        segmentId: 'accepts_personalized_ads',
                        segmentType: 'CONSENT'
                    }
                },
                update: {
                    membershipScore: 1.0,
                    lastUpdatedAt: new Date()
                },
                create: {
                    userId,
                    segmentId: 'accepts_personalized_ads',
                    segmentName: 'Accepte publicités personnalisées',
                    segmentType: 'CONSENT',
                    segmentCategory: 'PREFERENCES',
                    membershipScore: 1.0,
                    confidence: 1.0,
                    source: 'AUTOMATIC',
                    addedAt: new Date(),
                    lastUpdatedAt: new Date()
                }
            });
        } else {
            // Retirer du segment
            await prisma.userSegment.deleteMany({
                where: {
                    userId,
                    segmentId: 'accepts_personalized_ads'
                }
            });
        }
    };

    async logEvent({
        userId,
        type,
        adId = null,
        sellerId = null,
        categorySlug = null,
        duration = null,
        source = 'feed',
    }) {
        if (!userId || !type) return

        try {
            // Exécuter en parallèle : log + mise à jour des compteurs
            await Promise.all([
                // 1. Persister l'événement brut
                prisma.userEvent.create({
                    data: {
                        userId,
                        type,
                        adId,
                        sellerId,
                        categorySlug,
                        duration,
                        source,
                    },
                }),

                // 2. Mettre à jour les intérêts de l'utilisateur
                categorySlug ? updateInterests({ userId, categorySlug, type }) : Promise.resolve(),

                // 3. Mettre à jour les compteurs dénormalisés de l'annonce
                adId ? updateAdCounters({ adId, type }) : Promise.resolve(),
            ])
        } catch (error) {
            // Ne jamais bloquer le flux principal — log silencieux
            console.error('[feedEventService] logEvent error:', err.message)
        }
    };

    async updateInterests({ userId, categorySlug, type }) {
        const weight = EVENT_WEIGHTS[type]
        if (!weight || weight === 0) return

        await prisma.userInterest.upsert({
            where: {
                userId_categorySlug: { userId, categorySlug },
            },
            update: {
                score: { increment: weight },
                eventCount: { increment: 1 },
            },
            create: {
                userId,
                categorySlug,
                score: Math.max(0, weight), // Pas de score négatif à la création
                eventCount: 1,
            },
        })
    };

    async updateAdCounters({ adId, type }) {
        // Mapping type → champ compteur sur Ad
        const counterField = {
            VIEW: 'viewedCount',
            CLICK: 'clickedCount',
            SAVE: 'savedCount',
            SHARE: 'sharedCount',
            COMMENT: 'commentsCount',
            REPOST: 'repostCount',
        }[type]

        if (!counterField) return  // LIKE/LOVE gérés par le service de réactions

        await prisma.ad.update({
            where: { id: adId },
            data: { [counterField]: { increment: 1 } },
        }).catch(() => { })  // Silencieux si l'annonce a été supprimée
    };

    async getUserTopCategories(userId, limit = 5) {
    const interests = await prisma.userInterest.findMany({
        where: { userId, score: { gt: 0 } },
        orderBy: { score: 'desc' },
        take: limit,
        select: { categorySlug: true, score: true },
    })
    return interests.map(i => i.categorySlug)
}
};

module.exports = new UserService();