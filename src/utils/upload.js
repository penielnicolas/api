const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary').cloudinary;

// ✅ Vérifier que Cloudinary est bien configuré
if (!cloudinary.config().cloud_name) {
    console.error('❌ Cloudinary non configuré - Vérifiez les variables d\'environnement');
    throw new Error('Cloudinary configuration manquante');
}

// ✅ Configuration du stockage Cloudinary CORRIGÉE
const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: (req, file) => {
            // Dossier différent selon le type d'upload
            if (req.originalUrl.includes('/users/avatar')) {
                return 'adscity/users/avatars';
            } else if (req.originalUrl.includes('/services/orders')) {
                return 'adscity/services/orders';
            } else if (req.originalUrl.includes('/ads/images')) {
                return 'adscity/ads/images';
            }
            return 'adscity/uploads';
        },
        format: async (req, file) => {
            // Convertir en WebP pour meilleure compression
            return 'webp';
        },
        transformation: [
            { width: 500, height: 500, crop: 'fill', gravity: 'auto' },
            { quality: 'auto', fetch_format: 'auto' }
        ],
        public_id: (req, file) => {
            const timestamp = Date.now();
            const userId = req.user?.id || 'anonymous';
            const random = Math.random().toString(36).substring(2, 8);
            return `avatar_${userId}_${timestamp}_${random}`;
        },
        resource_type: 'image'
    },
});

// ✅ Filtrage des fichiers amélioré
const fileFilter = (req, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];

    if (allowedMimes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new AppError(`Type de fichier non supporté: ${file.mimetype}. Types autorisés: ${allowedMimes.join(', ')}`, 400), false);
    }
};

// ✅ Configuration Multer
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB max
    }
});

// ✅ Middleware de gestion d'erreurs pour Multer
const handleUploadErrors = (error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return next(new AppError('Fichier trop volumineux (max 5MB)', 400));
        }
        if (error.code === 'LIMIT_UNEXPECTED_FILE') {
            return next(new AppError('Nombre de fichiers excessif', 400));
        }
    }
    next(error);
};

module.exports = {
    upload,
    handleUploadErrors
};