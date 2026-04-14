const cloudinary = require('../../config/cloudinary').cloudinary;
const fs = require('fs');

class UploadsService {
    async uploadStoreAvatar(file) {
        const result = await cloudinary.uploader.upload(file.path, {
            folder: 'stores/avatars',
            resource_type: 'image',
            access_mode: 'public'
        });

        return {
            publicId: result.public_id,
            access_mode: result.access_mode,
            url: result.secure_url
        };
    }

    async uploadKyc(file) {
        const result = await cloudinary.uploader.upload(file.path, {
            folder: 'kyc/vendors',
            resource_type: 'auto',
            // ❌ PAS access_mode ici
        });

        return {
            publicId: result.public_id,
            assetId: result.asset_id,
            version: result.version,
            uploadedAt: new Date(),
        };
    };

    async uploadFile(file, folder = 'ads/images') {
        try {
            const result = await cloudinary.uploader.upload(file.path, {
                folder,
                resource_type: 'auto',
            });
            // Supprimer le fichier temporaire
            fs.unlink(file.path, (err) => {
                if (err) console.error('Erreur suppression fichier temporaire:', err);
            });
            return {
                url: result.secure_url,
                publicId: result.public_id,
            };
        } catch (error) {
            console.error('Erreur upload:', error);
            throw new Error('Échec de l\'upload');
        }
    }
};

module.exports = new UploadsService();