const { cloudinary } = require("../config/cloudinary");

class CloudinaryService {
    // Upload multiple d'images pour une annonce
    static async uploadListingImages(files, listingId, userId) {
        try {
            const uploadPromises = files.map(async (file, index) => {
                const b64 = Buffer.from(file.buffer).toString('base64');
                const dataURI = `data:${file.mimetype};base64,${b64}`;

                const uploadResult = await cloudinary.uploader.upload(dataURI, {
                    folder: `adscity/listings/${listingId || 'temp'}`,
                    public_id: `listing_${userId}_${Date.now()}_${index}`,
                    transformation: [
                        { width: 1200, height: 800, crop: 'limit' }, // Version principale
                        { quality: 'auto', fetch_format: 'auto' }
                    ],
                    context: `user=${userId}|listing=${listingId}`,
                    tags: ['listing', `user-${userId}`]
                });

                return {
                    url: uploadResult.secure_url,
                    publicId: uploadResult.public_id,
                    width: uploadResult.width,
                    height: uploadResult.height,
                    format: uploadResult.format,
                    bytes: uploadResult.bytes,
                    isPrimary: index === 0 // Première image = image principale
                };
            });

            const results = await Promise.all(uploadPromises);
            return results;
        } catch (error) {
            console.error('❌ Erreur upload images annonce:', error);
            throw new Error('Erreur lors du téléchargement des images');
        }
    }

    // Supprimer une image
    static async deleteImage(publicId) {
        try {
            await cloudinary.uploader.destroy(publicId);
            console.log(`✅ Image supprimée: ${publicId}`);
            return true;
        } catch (error) {
            console.error('❌ Erreur suppression image:', error);
            throw new Error('Erreur lors de la suppression de l\'image');
        }
    }

    // Supprimer toutes les images d'une annonce
    static async deleteListingImages(listingId) {
        try {
            const result = await cloudinary.api.delete_resources_by_prefix(
                `adscity/listings/${listingId}`
            );
            console.log(`✅ Images annonce ${listingId} supprimées`);
            return result;
        } catch (error) {
            console.error('❌ Erreur suppression images annonce:', error);
            throw new Error('Erreur lors de la suppression des images de l\'annonce');
        }
    }

    // Générer des thumbnails
    static generateThumbnailUrl(publicId, width = 300, height = 200) {
        return cloudinary.url(publicId, {
            transformation: [
                { width, height, crop: 'fill' },
                { quality: 'auto', fetch_format: 'auto' }
            ]
        });
    }

    // Vérifier les images uploadées
    static validateImages(files, maxFiles = 10, maxSize = 10 * 1024 * 1024) {
        if (!files || files.length === 0) {
            throw new Error('Au moins une image est requise');
        }

        if (files.length > maxFiles) {
            throw new Error(`Maximum ${maxFiles} images autorisées`);
        }

        const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

        for (const file of files) {
            if (!validTypes.includes(file.mimetype)) {
                throw new Error('Formats supportés: JPEG, PNG, WebP, GIF');
            }

            if (file.size > maxSize) {
                throw new Error('Taille maximale par image: 10MB');
            }
        }

        return true;
    }
};

module.exports = CloudinaryService;