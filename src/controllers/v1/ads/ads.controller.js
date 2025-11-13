const multer = require('multer');
const { prisma } = require("../../../config/database");
const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const { cloudinary } = require('../../../config/cloudinary');
const ActivityService = require('../../../services/user-activity.service');

exports.getAds = catchAsync(async (req, res, next) => {
    const ads = await prisma.ad.findMany({
        where: {
            isActive: true,
            status: { in: ['ACTIVE', 'APPROVED'] },
            expiresAt: { gt: new Date() }
        },
        select: {
            id: true,
            details: true,
            location: true,
            images: true,
            category: true,
            subcategory: true,
            author: true,
            createdAt: true,
            updatedAt: true,
            moderatedAt: true,
            expiresAt: true,
            views: true,
            clicks: true,
            shares: true,
            likes: true,
            comments: true,
            isActive: true,
            status: true
        },
        orderBy: {
            createdAt: 'desc'
        }
    });

    if (ads.length === 0) {
        return next(new AppError('Aucune annonce trouvée', 404));
    }

    res.status(200).json({
        success: true,
        message: 'Annonces récupérées avec succès',
        data: ads
    });
});

exports.getPostById = catchAsync(async (req, res, next) => {
    const { postId } = req.params;

    const post = await prisma.ad.findUnique({
        where: { id: postId },
        select: {
            id: true,
            details: true,
            location: true,
            images: true,
            category: true,
            subcategory: true,
            author: true,
            createdAt: true,
            updatedAt: true,
            moderatedAt: true,
            expiresAt: true,
            views: true,
            clicks: true,
            shares: true,
            likes: true,
            comments: true,
            isActive: true,
            status: true
        },
    });

    if (!post) {
        return next(new AppError('Annonce non trouvée', 404));
    }

    if (!post.isActive || (post.expiresAt && post.expiresAt < new Date())) {
        return next(new AppError('Cette annonce n\'est plus active', 410));
    }

    res.status(200).json({
        success: true,
        message: 'Annonce récupérée avec succès',
        data: post
    });
});

exports.deleteAdById = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const { postId } = req.params;

    // Vérifier si l'annonce existe
    const ad = await prisma.ad.findUnique({
        where: { id: postId },
        select: { authorId: true }
    });

    if (!ad) {
        return next(new AppError('Annonce non trouvée', 404));
    }

    // Vérifier l'autorisation
    if (ad.authorId !== userId) {
        return next(new AppError('Vous n\'êtes pas autorisé à supprimer cette annonce', 403));
    }

    // Supprimer les images associées de Cloudinary
    const adImages = await prisma.adImage.findMany({
        where: { adId: postId },
        select: { publicId: true }
    });

    for (const img of adImages) {
        try {
            await cloudinary.uploader.destroy(img.publicId);
            await prisma.adImage.delete({ where: { publicId: img.publicId } });
        } catch (error) {
            console.error("Erreur lors de la suppression de l'image Cloudinary:", error);
        }
    };

    // Supprimer l'annonce de la base de données
    await prisma.ad.delete({
        where: { id: postId }
    });
});

exports.createAdPost = catchAsync(async (req, res, next) => {
    const userId = req.user.id;

    const {
        category,
        subcategory,
        details,
        images,
        location,
        audience
    } = req.body;

    // ✅ Validation des données requises
    if (!category || !subcategory || !details || !location || !audience) {
        return next(new AppError('Tous les champs obligatoires doivent être remplis', 400));
    }

    // ✅ Validation des images
    if (!images || !Array.isArray(images) || images.length === 0) {
        return next(new AppError('Au moins une image est requise', 400));
    }

    // ✅ Créer l'annonce dans la base de données
    const newAd = await prisma.ad.create({
        data: {
            authorId: userId,
            category,
            subcategory,
            details: typeof details === 'string' ? JSON.parse(details) : details,
            location: typeof location === 'string' ? JSON.parse(location) : location,
            // audience: typeof audience === 'string' ? JSON.parse(audience) : audience,
            status: 'PENDING',
            isActive: true,
            visibility: audience,
            images: {
                create: images.map((img, index) => ({
                    userId,
                    originalUrl: img.originalUrl,
                    largeUrl: img.largeUrl,
                    mediumUrl: img.mediumUrl,
                    smallUrl: img.smallUrl,
                    thumbnailUrl: img.thumbnailUrl,
                    fileSize: img.fileSize,
                    mimeType: img.mimeType,
                    dimensions: img.dimensions,
                    order: index,
                    isPrimary: index === 0 // Première image = principale
                }))
            }
        },
        include: {
            images: true,
            user: {
                select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    avatar: true
                }
            }
        }
    });

    // ✅ Log de création
    await ActivityService.log(userId, 'CREATE_AD_POST', `Création de l'annonce ID ${newAd.id}`, req);

    res.status(201).json({
        success: true,
        message: 'Annonce créée avec succès et en attente de modération',
        data: newAd
    });
});

exports.getPostsByCategory = catchAsync(async (req, res, next) => {
    const { slug } = req.params;

    if (!slug) {
        return next(new AppError("Le paramètre slug est obligatoire", 400));
    }

    const ads = await prisma.ad.findMany({
        where: {
            category: slug,
            isActive: true,
            status: { in: ['ACTIVE', 'APPROVED'] },
            expiresAt: { gt: new Date() }
        },
        select: {
            id: true,
            details: true,
            location: true,
            images: true,
            category: true,
            subcategory: true,
            author: true,
            createdAt: true,
            updatedAt: true,
            moderatedAt: true,
            expiresAt: true,
            views: true,
            clicks: true,
            shares: true,
            likes: true,
            comments: true,
            isActive: true,
            status: true
        },
        orderBy: {
            createdAt: 'desc'
        }
    });

    if (ads.length === 0) {
        return next(new AppError('Aucune annonce trouvée', 404));
    }

    res.status(200).json({
        success: true,
        message: 'Annonces récupérées avec succès',
        data: ads
    });
});

exports.getPostsByUser = catchAsync(async (req, res, next) => {
    const userId = req.user.id;

    // Vérifier si l'utilisateur existe
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true }
    });

    if (!user) {
        return next(new AppError('Utilisateur non trouvé', 404));
    }

    // Vérifier que l'utilisateur a les droits d'accès
    if (req.user.id !== user.id) {
        return next(new AppError('Vous n\'êtes pas autorisé à accéder à ces annonces', 403));
    }

    const posts = await prisma.ad.findMany({
        where: { authorId: userId },
        orderBy: { createdAt: 'desc' }
    });

    if (posts.length === 0) {
        return next(new AppError('Aucune annonce trouvée pour cet utilisateur', 404));
    }

    res.status(200).json({
        success: true,
        message: 'Annonces récupérées avec succès',
        data: posts
    });
});

exports.uploadFile = [
    multer({
        storage: multer.memoryStorage(),
        fileFilter: (req, file, cb) => {
            if (file.mimetype.startsWith('image/')) {
                cb(null, true);
            } else {
                cb(new AppError('Seules les images sont autorisées (JPEG, PNG, GIF, WebP)', 400), false);
            }
        },
        limits: {
            fileSize: 5 * 1024 * 1024
        }
    }).single('image'),

    catchAsync(async (req, res, next) => {
        const userId = req.user.id;

        if (!req.file) {
            return next(new AppError('Aucun fichier image sélectionné', 400));
        }

        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true }
        });

        if (!user) {
            return next(new AppError('Utilisateur non trouvé', 404));
        }

        try {
            const b64 = Buffer.from(req.file.buffer).toString('base64');
            const dataURI = `data:${req.file.mimetype};base64,${b64}`;

            // Upload versions multiples sur Cloudinary
            const uploadPromises = [
                // Version originale
                cloudinary.uploader.upload(dataURI, {
                    folder: 'adscity/ads/images',
                    public_id: `img_${userId}_${Date.now()}_original`,
                    transformation: [
                        { quality: 'auto', fetch_format: 'auto' }
                    ]
                }),
                // Version large
                cloudinary.uploader.upload(dataURI, {
                    folder: 'adscity/ads/images',
                    public_id: `img_${userId}_${Date.now()}_large`,
                    transformation: [
                        { width: 1200, height: 800, crop: 'limit' },
                        { quality: 'auto', fetch_format: 'auto' }
                    ]
                }),
                // Version medium
                cloudinary.uploader.upload(dataURI, {
                    folder: 'adscity/ads/images',
                    public_id: `img_${userId}_${Date.now()}_medium`,
                    transformation: [
                        { width: 800, height: 600, crop: 'limit' },
                        { quality: 'auto', fetch_format: 'auto' }
                    ]
                }),
                // Version small
                cloudinary.uploader.upload(dataURI, {
                    folder: 'adscity/ads/images',
                    public_id: `img_${userId}_${Date.now()}_small`,
                    transformation: [
                        { width: 400, height: 300, crop: 'limit' },
                        { quality: 'auto', fetch_format: 'auto' }
                    ]
                }),
                // Version thumbnail
                cloudinary.uploader.upload(dataURI, {
                    folder: 'adscity/ads/images',
                    public_id: `img_${userId}_${Date.now()}_thumbnail`,
                    transformation: [
                        { width: 150, height: 150, crop: 'fill', gravity: 'auto' },
                        { quality: 'auto', fetch_format: 'auto' }
                    ]
                })
            ];

            const results = await Promise.all(uploadPromises);

            console.log("Upload réussi sur Cloudinary:", results);

            res.status(200).json({
                success: true,
                message: 'Image uploadée avec succès',
                data: {
                    originalUrl: results[0].secure_url,
                    largeUrl: results[1].secure_url,
                    mediumUrl: results[2].secure_url,
                    smallUrl: results[3].secure_url,
                    thumbnailUrl: results[4].secure_url,
                    fileSize: req.file.size,
                    mimeType: req.file.mimetype,
                    publicId: results[0].public_id,
                    dimensions: `${results[0].width}x${results[0].height}`
                }
            });
        } catch (error) {
            console.error("Erreur lors de l'upload sur Cloudinary:", error);
            return next(new AppError("Erreur lors de l'upload de l'image", 500));
        }
    })
];

exports.trackMetric = catchAsync(async (req, res, next) => {
    const { postId } = req.params;
    const { metricType, userId, duration, clickType, ...additionalData } = req.body;

    if (req.user.id !== userId) {
        return next(new AppError("Vous n'etes pas autorisés", 403));
    }

    // 1. Mettre à jour les compteurs principaux
    if (metricType === 'view') {
        await prisma.ad.update({
            where: { id: postId },
            data: { views: { increment: 1 } }
        });
    } else if (metricType === 'click') {
        await prisma.ad.update({
            where: { id: postId },
            data: { clicks: { increment: 1 } }
        });
    }

    // 2. Logger l'événement détaillé
    await prisma.adMetric.create({
        data: {
            postId: postId,
            metricType,
            userId: userId || null,
            duration: duration || null,
            clickType: clickType || null,
            additionalData: additionalData || {},
            recordedAt: new Date()
        }
    });

    // 3. Mettre à jour le temps total de vue
    if (metricType === 'time_spent' && duration) {
        await prisma.ad.update({
            where: { id: postId },
            data: { totalViewTime: { increment: duration } }
        });
    };

    res.json({ success: true });
});