const multer = require('multer');
const { prisma } = require("../config/database");
const EmailService = require("../services/email.service");
const { AppError } = require("../utils/app-error");
const { catchAsync } = require("../utils/catch-async");
const { cloudinary } = require('../config/cloudinary');
const ActivityTrackingService = require('../services/activity-tracking.service');
const { comparePassword, hashPassword } = require('../utils/jwt');
const ActivityService = require('../services/user-activity.service');

exports.subscribe = catchAsync(async (req, res, next) => {
    const subscription = req.body;
    if (!subscription || !subscription.endpoint || !subscription.keys) {
        return next(new AppError("Subscription invalide", 400));
    }

    await Push.addSubscription(subscription);
    res.status(200).json({ success: true, message: "Subscription enregistrée !" });
});

exports.notify = catchAsync(async (req, res, next) => {
    const { title, body, url } = req.body;

    const payload = { title, body, url, icon: "/favicon.png" };
    await Push.sendNotification(payload);

    res.json({ message: "Notifications envoyées !" });
});

exports.getUserById = catchAsync(async (req, res, next) => {
    const { userId } = req.params;

    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            firstName: true,
            lastName: true,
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

exports.updateUserPassword = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const { password } = req.body;

    // Validation des données
    if (!password) {
        return next(new AppError('Le mot de passe est obligatoire', 400));
    }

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
        return next(new AppError('Utilisateur non trouvé', 404));
    }

    // Vérifier le mot de passe actuel
    const isCurrentPasswordValid = await comparePassword(password, user.password);
    if (!isCurrentPasswordValid) {
        return next(new AppError('Le mot de passe actuel est incorrect', 401));
    }

    // Hacher le nouveau mot de passe
    const hashedPassword = await hashPassword(password);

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

    await ActivityService.log(user.id, 'PASSWORD_CHANGED', "Mot de passe mis à jour", req);

    // Envoyer un email de notification
    const userEmail = user.emails[0]?.email;
    if (userEmail) {
        const sendToUser = {
            firstName: user.firstName,
            lastName: user.lastName,
            avatar: user.avatar,
            email: userEmail
        }
        await EmailService.sendPasswordChangedEmail(sendToUser);
    }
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
                console.log(`✅ Ancien avatar supprimé: ${user.av}`);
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

exports.saveUserAddress = catchAsync(async (req, res, next) => {
    const userId = req.user.id;

    const { type, street, city, country, label, isDefault = false } = req.body;

    // ✅ Validation des champs obligatoires
    if (!type || !street || !city || !country) {
        return next(new AppError('Tous les champs sont obligatoires', 400));
    }

    // Vérifier que l'utilisateur existe
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            id: true,
            password: true,
            firstName: true,
            lastName: true,
            avatar: true,
            address: true
        }
    });

    if (!user) {
        return next(new AppError('Utilisateur non trouvé', 404));
    }

    try {
        // ✅ Si isDefault=true, désactiver les autres adresses par défaut
        if (isDefault) {
            await prisma.address.updateMany({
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
        const existingAddress = await prisma.address.findFirst({
            where: {
                userId: userId,
                type: type
            }
        });

        let savedAddress;

        if (existingAddress) {
            // ✅ Mettre à jour l'adresse existante
            savedAddress = await prisma.address.update({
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
            savedAddress = await prisma.address.create({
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

        // ✅ Récupérer toutes les adresses de l'utilisateur
        const userAddresses = await prisma.address.findMany({
            where: { userId: userId },
            orderBy: [
                { isDefault: 'desc' },
                { createdAt: 'desc' }
            ]
        });

        res.status(200).json({
            success: true,
            message: existingAddress ? 'Adresse mise à jour' : 'Adresse sauvegardée avec succès',
            data: {
                address: savedAddress,
                allAddresses: userAddresses,
                user: user,
            }
        });

    } catch (error) {
        console.error('❌ Erreur détaillée sauvegarde adresse:', error);

        // ✅ Afficher plus de détails sur l'erreur
        if (error.meta) {
            console.error('Détails meta:', error.meta);
        }

        return next(new AppError(`Erreur lors de la sauvegarde: ${error.message}`, 500));
    }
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
});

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
});

exports.getUserAds = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const {
        status,
        category,
        dateRange,
        search
    } = req.query;

    // Vérifier que User existe
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, isActive: true, status: true }
    });

    if (!user) {
        return next(new AppError('Utilisateur non trouvé', 404));
    }

    if (!user.isActive || !user.status === 'ACTIVE') {
        return next(new AppError('Compte utilisateur désactivé', 403));
    }

    // Construire les conditions de filtrage
    const whereConditions = {
        authorId: userId,
        // Exclure les annonces supprimées
        status: { not: 'DELETED' }
    };

    // Filtre par statut
    if (status && status !== 'all') {
        whereConditions.status = status;
    }

    // Filtre par catégorie
    if (category && category !== 'all') {
        whereConditions.categoryId = category;
    }

    // Filtre par date
    if (dateRange && dateRange !== 'all') {
        const now = new Date();
        let startDate;

        switch (dateRange) {
            case 'today':
                startDate = new Date(now.setHours(0, 0, 0, 0));
                break;
            case 'week':
                startDate = new Date(now.setDate(now.getDate() - 7));
                break;
            case 'month':
                startDate = new Date(now.setMonth(now.getMonth() - 1));
                break;
            case 'year':
                startDate = new Date(now.setFullYear(now.getFullYear() - 1));
                break;
        }

        if (startDate) {
            whereConditions.createdAt = {
                gte: startDate
            };
        }
    }

    // Filtre par recherche
    if (search) {
        whereConditions.OR = [
            {
                title: {
                    contains: search,
                    mode: 'insensitive'
                }
            },
            {
                description: {
                    contains: search,
                    mode: 'insensitive'
                }
            }
        ];
    }

    // Récupérer les annonces avec les filtres
    const userAds = await prisma.ad.findMany({
        where: whereConditions,
        include: {
            category: {
                select: {
                    id: true,
                    name: true,
                    slug: true
                }
            },
            images: {
                take: 1, // Première image seulement
                orderBy: { order: 'asc' }
            },
            _count: {
                select: {
                    shares: true,
                    reactions: true,
                    views: true,
                    likes: true,
                    comments: true
                }
            }
        },
        orderBy: {
            createdAt: 'desc'
        }
    });

    // Calculer les statistiques
    const stats = await prisma.ad.groupBy({
        by: ['status'],
        where: { authorId: userId },
        _count: {
            id: true
        }
    });

    // Formater les statistiques
    const formattedStats = {
        total: userAds.length,
        published: stats.find(s => s.status === 'ACTIVE')?._count?.id || 0,
        draft: stats.find(s => s.status === 'DRAFT')?._count?.id || 0,
        pending: stats.find(s => s.status === 'PENDING')?._count?.id || 0,
        expired: stats.find(s => s.status === 'EXPIRED')?._count?.id || 0,
        archived: stats.find(s => s.status === 'ARCHIVED')?._count?.id || 0
    };

    if (userAds.length === 0) {
        return next(new AppError("Aucune annonce pour cet User", 404));
    }

    res.status(200).json({
        success: true,
        message: userAds.length > 0
            ? `${userAds.length} annonce(s) trouvée(s)`
            : "Aucune annonce trouvée",
        data: {
            ads: userAds,
            stats: formattedStats,
            filters: {
                applied: Object.keys(req.query).length > 0,
                ...req.query
            }
        }
    })
});