const multer = require('multer');
const { prisma } = require("../../../config/database");
const EmailService = require("../../../services/email.service");
const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const { cloudinary } = require('../../../config/cloudinary');
const ActivityTrackingService = require('../../../services/activity-tracking.service');
const { includes } = require('zod');
const { comparePassword } = require('../../../utils/jwt');

exports.getUserById = catchAsync(async (req, res, next) => {
    const { userId } = req.params;

    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            emailVerified: true,
            phoneVerified: true,
            country: true,
            address: true,
            ads: true,
            shops: true
        }
    });

    if (!user) {
        return next(new AppError("User not found", 404));
    }

    res.json({
        success: true,
        message: "User found",
        data: user
    });
});

exports.getUsers = catchAsync(async (req, res, next) => {
    const users = await prisma.user.findMany({
        select: {
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            emailVerified: true,
            phoneVerified: true,
            country: true,
            address: true,
            ads: true,
            shops: true
        }
    });

    if (!users) {
        return next(new AppError("No user found", 404));
    }

    res.json({
        success: true,
        message: "Users found",
        count: users.length,
        data: users
    });
});

exports.updateUserName = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const { firstName, lastName } = req.body;

    // Validation des données
    if (!firstName || !lastName) {
        return next(new AppError('Le prénom et le nom sont obligatoires', 400));
    }

    if (firstName.trim().length < 2 || lastName.trim().length < 2) {
        return next(new AppError('Le prénom et le nom doivent contenir au moins 2 caractères', 400));
    }

    // Vérifier que l'utilisateur existe
    const user = await prisma.user.findUnique({
        where: { id: userId }
    });

    if (!user) {
        return next(new AppError('Utilisateur non trouvé', 404));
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

    res.status(200).json({
        success: true,
        message: 'Nom mis à jour avec succès',
        data: {
            user: updatedUser
        }
    });
});

exports.updateUserEmail = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const { email } = req.body;

    // Validation des données
    if (!email) {
        return next(new AppError('L\'email est obligatoire', 400));
    }

    // Validation du format email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return next(new AppError('Format d\'email invalide', 400));
    }

    // Vérifier que l'utilisateur existe
    const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
            emails: true
        }
    });

    if (!user) {
        return next(new AppError('Utilisateur non trouvé', 404));
    }

    // Vérifier si l'email existe déjà pour un autre utilisateur
    const existingEmail = await prisma.email.findFirst({
        where: {
            email: email,
            userId: { not: userId } // Exclure l'utilisateur actuel
        }
    });

    if (existingEmail) {
        return next(new AppError('Cet email est déjà utilisé par un autre compte', 400));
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
                email: email,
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
                    email: email,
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
    await EmailService.sendVerificationToken(email, user);

    res.status(200).json({
        success: true,
        message: 'Email mis à jour avec succès. Un email de vérification a été envoyé.',
        data: {
            user: result.updatedUser,
            email: {
                email: result.updatedEmail.email,
                verified: result.updatedEmail.verified,
                types: result.updatedEmail.types
            }
        }
    });
});

exports.updateUserAvatar = [
    // Middleware Multer pour la mémoire (pas de stockage disque)
    multer({
        storage: multer.memoryStorage(), // Stocker en mémoire pour Cloudinary
        fileFilter: (req, file, cb) => {
            if (file.mimetype.startsWith('image/')) {
                cb(null, true);
            } else {
                cb(new AppError('Seules les images sont autorisées (JPEG, PNG, GIF, WebP)', 400), false);
            }
        },
        limits: {
            fileSize: 5 * 1024 * 1024 // 5MB max
        }
    }).single('avatar'),

    catchAsync(async (req, res, next) => {
        const userId = req.user.id;

        // Vérifier qu'un fichier a été uploadé
        if (!req.file) {
            return next(new AppError('Aucun fichier image sélectionné', 400));
        }

        // Vérifier que l'utilisateur existe
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { avatar: true, avatarPublicId: true }
        });

        if (!user) {
            return next(new AppError('Utilisateur non trouvé', 404));
        }

        // Supprimer l'ancien avatar de Cloudinary s'il existe
        if (user.avatarPublicId) {
            try {
                await cloudinary.uploader.destroy(user.avatarPublicId);
                console.log(`✅ Ancien avatar supprimé: ${user.avatarPublicId}`);
            } catch (error) {
                console.error('❌ Erreur suppression ancien avatar:', error.message);
                // Continuer même si la suppression échoue
            }
        }

        // Upload du nouvel avatar sur Cloudinary
        try {
            // Convertir le buffer en base64 pour Cloudinary
            const b64 = Buffer.from(req.file.buffer).toString('base64');
            const dataURI = `data:${req.file.mimetype};base64,${b64}`;

            // Upload vers Cloudinary
            const uploadResult = await cloudinary.uploader.upload(dataURI, {
                folder: 'adscity/avatars',
                public_id: `avatar_${userId}_${Date.now()}`,
                transformation: [
                    { width: 300, height: 300, crop: 'fill', gravity: 'face' },
                    { quality: 'auto', fetch_format: 'auto' }
                ],
                overwrite: false
            });

            // Mettre à jour l'utilisateur dans la base de données
            const updatedUser = await prisma.user.update({
                where: { id: userId },
                data: {
                    avatar: uploadResult.secure_url,
                    avatarPublicId: uploadResult.public_id,
                    updatedAt: new Date()
                },
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    avatar: true,
                    avatarPublicId: true,
                    createdAt: true,
                    updatedAt: true
                }
            });

            res.status(200).json({
                success: true,
                message: 'Photo de profil mise à jour avec succès',
                data: {
                    user: updatedUser
                }
            });
        } catch (uploadError) {
            console.error('❌ Erreur upload Cloudinary:', uploadError);
            return next(new AppError('Erreur lors du téléchargement de l\'image', 500));
        }
    })
];

exports.getUserSearchHistory = catchAsync(async (req, res, next) => {
    const userId = req.user.id; // Récupéré du middleware authenticate

    const searchHistory = await prisma.searchHistory.findMany({
        where: { userId: userId },
        orderBy: { createdAt: 'desc' },
        take: 10 // Limiter aux 10 dernières recherches
    });

    // Extraire seulement les queries pour la compatibilité frontend
    const queries = searchHistory.map(item => item.query);

    res.json({
        success: true,
        message: "Search history fetched successfully",
        data: queries
    });
});

exports.saveUserSearchHistory = catchAsync(async (req, res, next) => {
    const { query } = req.body;
    const userId = req.user.id;

    if (!query || !query.trim()) {
        return next(new AppError("Search Query is missing", 400));
    }

    // Vérifier si la recherche existe déjà récemment
    const existingSearch = await prisma.searchHistory.findFirst({
        where: {
            userId: userId,
            query: query.trim()
        },
        orderBy: { createdAt: 'desc' }
    });

    // Si la recherche existe déjà dans les dernières 24h, on la met à jour
    if (existingSearch) {
        await prisma.searchHistory.update({
            where: { id: existingSearch.id },
            data: { createdAt: new Date() }
        });
    } else {
        // Sinon, créer une nouvelle entrée
        await prisma.searchHistory.create({
            data: {
                query: query.trim(),
                userId: userId
            }
        });

        // Supprimer les anciennes recherches si plus de 10
        const userSearches = await prisma.searchHistory.findMany({
            where: { userId: userId },
            orderBy: { createdAt: 'desc' }
        });

        if (userSearches.length > 10) {
            const searchesToDelete = userSearches.slice(10);
            await prisma.searchHistory.deleteMany({
                where: {
                    id: { in: searchesToDelete.map(search => search.id) }
                }
            });
        }
    }

    res.json({
        success: true,
        message: "Search Query stored successfully",
    });
});

exports.clearSearchHistory = catchAsync(async (req, res, next) => {
    const userId = req.user.id;

    await prisma.searchHistory.deleteMany({
        where: { userId: userId }
    });

    res.json({
        success: true,
        message: "Search history cleared successfully"
    });
});

exports.removeSearchHistoryItem = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const { query } = req.body;

    await prisma.searchHistory.deleteMany({
        where: {
            userId: userId,
            query: query
        }
    });

    res.json({
        success: true,
        message: "Search item removed successfully"
    });
});

exports.logUserActivity = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const { pageData, technicalData } = req.body;

    // Inclure l'IP réelle de la requête
    const enhancedTechnicalData = {
        ...technicalData,
        realIp: req.ip // IP réelle du client
    };

    const activity = await ActivityTrackingService.trackPageView(userId, pageData, enhancedTechnicalData);

    if (!activity) {
        return next(new AppError("Failed to log user activity", 500));
    }

    res.status(201).json({
        success: true,
        message: "User activity logged successfully",
        data: activity
    });
})

exports.getUserActivity = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const { limit = 50 } = req.query;

    const activities = await ActivityTrackingService.getUserActivities(userId, parseInt(limit));

    if (!activities) {
        return next(new AppError("Aucune activité trouvée pour cet utilisateur", 404));
    }

    res.status(200).json({
        success: true,
        message: "User activities fetched successfully",
        activities: activities
    });
});

exports.deleteUserActivity = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const { activityId } = req.params;

    if (!activityId) {
        return next(new AppError("Activity ID is required", 400));
    }

    // Vérifier que l'activité appartient à l'utilisateur
    const activity = await prisma.myActivity.findFirst({
        where: {
            id: activityId,
            userId: userId
        }
    });

    if (!activity) {
        return next(new AppError('Activité non trouvée', 404));
    }

    await ActivityTrackingService.deleteActivity(userId, activityId);

    res.status(200).json({
        success: true,
        message: "User activity deleted successfully"
    });
});

exports.clearUserActivities = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    await ActivityTrackingService.clearUserActivities(userId);

    res.status(200).json({
        success: true,
        message: "All user activities cleared successfully"
    });
});

exports.exportActivityData = catchAsync(async (req, res, next) => {
    const { activityId } = req.params;
    const userId = req.user.id;

    // Vérifier que l'activité appartient à l'utilisateur
    const activity = await prisma.myActivity.findFirst({
        where: {
            id: activityId,
            userId: userId
        },
        include: {
            user: {
                select: {
                    firstName: true,
                    lastName: true,
                    emails: true,
                    phones: true
                }
            }
        }
    });

    if (!activity) {
        return next(new AppError('Activité non trouvée', 404));
    }

    // Préparer les données pour l'export
    const exportData = {
        metadata: {
            exportDate: new Date().toISOString(),
            exportType: 'single_activity',
            activityId: activity.id
        },
        activity: {
            id: activity.id,
            domain: activity.domain,
            pageTitle: activity.pageTitle,
            pageUrl: activity.pageUrl,
            pagePath: activity.pagePath,
            timestamp: activity.timestamp,
            technicalData: {
                ipAddress: activity.ipAddress,
                userAgent: activity.userAgent,
                location: activity.location,
                deviceInfo: activity.deviceInfo
            }
        },
        user: {
            id: activity.user.id,
            firstName: activity.user.firstName,
            lastName: activity.user.lastName,
            email: activity.user.emails.find(e => e.types.includes('PRIMARY'))?.email || null,
            phone: activity.user.phones.find(p => p.types.includes('PRIMARY'))?.phone || null
        }
    };

    res.status(200).json({
        success: true,
        message: 'Données exportées avec succès',
        data: exportData
    });
})

exports.exportAllActivitiesData = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const { password } = req.body;

    if (!password) {
        return next(new AppError('Mot de passe requis', 400));
    }

    // Vérifier le mot de passe
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { password: true } // Assurez-vous que le champ password est hashé
    });

    if (!user) {
        return next(new AppError('Utilisateur non trouvé', 404));
    }

    // Vérifier le mot de passe (vous aurez besoin de votre fonction de comparaison)
    const isPasswordValid = await comparePassword(password, user.password);
    if (!isPasswordValid) {
        return next(new AppError('Mot de passe incorrect', 401));
    }

    // Récupérer toutes les activités de l'utilisateur
    const activities = await prisma.myActivity.findMany({
        where: { userId },
        orderBy: { timestamp: 'desc' },
        include: {
            user: {
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    emails: true,
                    phones: true
                }
            }
        }
    });

    if (activities.length === 0) {
        return next(new AppError('Aucune activité à exporter', 404));
    }

    // Préparer les données pour l'export
    const exportData = activities.map(activity => ({
        activity: {
            id: activity.id,
            domain: activity.domain,
            pageTitle: activity.pageTitle,
            pageUrl: activity.pageUrl,
            pagePath: activity.pagePath,
            timestamp: activity.timestamp,
            timeSpent: activity.timeSpent,
            scrollDepth: activity.scrollDepth,
            technicalData: {
                ipAddress: activity.ipAddress,
                userAgent: activity.userAgent,
                location: activity.location,
                deviceInfo: activity.deviceInfo
            }
        },
        user: activity.user
    }));

    res.status(200).json({
        success: true,
        message: `${activities.length} activités exportées avec succès`,
        data: {
            activities: exportData,
            count: activities.length,
            exportDate: new Date().toISOString(),
            user: {
                id: req.user.id,
                firstName: req.user.firstName,
                lastName: req.user.lastName,
            }
        }
    });
})