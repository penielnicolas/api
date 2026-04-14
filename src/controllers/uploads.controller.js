const fs = require('fs');
const { cloudinary } = require("../config/cloudinary");
const { prisma } = require("../config/database");
const { AppError } = require("../utils/app-error");
const { catchAsync } = require("../utils/catch-async");

class UploadsController {};

module.exports = new UploadsController();


exports.uploadAdImage = catchAsync(async (req, res, next) => {
    const userId = req.user.id;

    if (!req.file) {
        return next(new AppError("Aucun fichier uploadé", 400));
    }

    // Vérifier que l'utilisateur existe
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true }
    });

    if (!user) {
        return next(new AppError("Utilisateur non trouvé", 404));
    }

    // ✅ 1. Upload vers Cloudinary
    const cloudinaryResult = await cloudinary.uploader.upload(req.file.path, {
        folder: `adscity/ads/user_${userId}`,
        transformation: [
            { width: 1200, height: 800, crop: 'limit', quality: 'auto' }, // large
            { width: 800, height: 600, crop: 'limit', quality: 'auto' },  // medium
            { width: 400, height: 300, crop: 'limit', quality: 'auto' },  // small
            { width: 150, height: 150, crop: 'thumb', quality: 'auto' }   // thumbnail
        ]
    });

    // ✅ 2. Nettoyer le fichier local
    if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
    }

    // ✅ 3. Préparer les URLs avec les transformations Cloudinary
    const basePublicId = cloudinaryResult.public_id;

    const imageData = {
        // ✅ URLs complètes Cloudinary
        originalUrl: cloudinaryResult.secure_url,
        largeUrl: cloudinary.url(basePublicId, {
            width: 1200,
            height: 800,
            crop: 'limit',
            quality: 'auto'
        }),
        mediumUrl: cloudinary.url(basePublicId, {
            width: 800,
            height: 600,
            crop: 'limit',
            quality: 'auto'
        }),
        smallUrl: cloudinary.url(basePublicId, {
            width: 400,
            height: 300,
            crop: 'limit',
            quality: 'auto'
        }),
        thumbnailUrl: cloudinary.url(basePublicId, {
            width: 150,
            height: 150,
            crop: 'thumb',
            quality: 'auto'
        }),

        // ✅ Métadonnées
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        dimensions: {
            width: cloudinaryResult.width,
            height: cloudinaryResult.height
        },

        // ✅ Référence Cloudinary
        cloudinaryPublicId: cloudinaryResult.public_id,
        format: cloudinaryResult.format
    };

    // ✅ 4. Réponse structurée
    res.status(200).json({
        success: true,
        message: "Image uploadée avec succès",
        data: imageData
    });
});

// Upload multiple avec gestion Cloudinary
exports.uploadImages = catchAsync(async (req, res, next) => {
    if (!req.files || req.files.length === 0) {
        return next(new AppError("Aucun fichier uploadé", 400));
    }

    const uploadResults = req.files.map(file => ({
        url: file.path,
        public_id: file.filename,
        format: file.format,
        bytes: file.size,
        secure_url: file.path // Cloudinary fournit déjà des URLs HTTPS
    }));

    res.status(200).json({
        success: true,
        message: 'Images uploadées avec succès',
        images: uploadResults
    });
});

// Upload spécifique pour l'avatar utilisateur
exports.uploadUserAvatar = catchAsync(async (req, res, next) => {
    if (!req.file) {
        return next(new AppError("Aucun fichier uploadé", 400));
    }

    const userId = req.user.id;

    // Vérifier que l'utilisateur existe
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, avatar: true }
    });

    if (!user) {
        return next(new AppError("Utilisateur non trouvé", 404));
    }

    // Supprimer l'ancien avatar s'il existe
    if (user.avatar) {
        try {
            // Extraire le public_id de l'URL Cloudinary
            const oldPublicId = extractPublicIdFromUrl(user.avatar);
            if (oldPublicId) {
                await cloudinary.uploader.destroy(oldPublicId);
            }
        } catch (error) {
            console.warn("Impossible de supprimer l'ancien avatar:", error);
            // Continuer même si la suppression échoue
        }
    }

    // Préparer les données de l'avatar
    const avatarData = {
        url: req.file.path,
        public_id: req.file.filename,
        format: req.file.format,
        bytes: req.file.size,
        secure_url: req.file.path
    };

    const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: {
            avatar: avatarData.secure_url,
            updatedAt: new Date()
        },
        select: {
            id: true,
            firstName: true,
            lastName: true,
            emails: true,
            phones: true,
            avatar: true,
            role: true,
            createdAt: true,
            updatedAt: true
        }
    });

    res.status(200).json({
        success: true,
        message: 'Avatar mis à jour avec succès',
        data: {
            avatarUrl: avatarData.secure_url
        },
        user: updatedUser // ✅ Retourner l'utilisateur complet mis à jour
    });
});

// Supprimer une image de Cloudinary
exports.deleteImage = catchAsync(async (req, res, next) => {
    const { public_id } = req.body;

    if (!public_id) {
        return next(new AppError("ID public manquant", 400));
    }

    const result = await cloudinary.uploader.destroy(public_id);

    if (result.result === 'ok') {
        return res.json({ success: true, message: 'Image supprimée avec succès' });
    } else {
        return next(new AppError("Image non trouvée", 400));
    }
});

// ✅ Helper pour extraire le public_id d'une URL Cloudinary
function extractPublicIdFromUrl(url) {
    try {
        const matches = url.match(/\/upload\/(?:v\d+\/)?([^\.]+)/);
        return matches ? matches[1] : null;
    } catch (error) {
        return null;
    }
}