const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const { prisma } = require('../config/database');

class CdnService {
    constructor() {
        this.cdnBaseUrl = process.env.CDN_BASE_URL || 'https://cdn.adscity.net';
        this.uploadServiceUrl = process.env.UPLOAD_SERVICE_URL || 'https://upload.adscity.net';
    }

    // Générer une URL signée pour upload
    async generateSignedUrl(userId, fileType, category) {
        const fileKey = this.generateFileKey(userId, fileType, category);

        const response = await axios.post(`${this.uploadServiceUrl}/generate-signed-url`, {
            key: fileKey,
            contentType: this.getContentType(fileType),
            category: category,
            maxSize: this.getMaxFileSize(category)
        });

        return response.data;
    }

    // Upload direct vers CDN
    async uploadToCdn(fileBuffer, fileName, userId, category) {
        const formData = new FormData();
        formData.append('file', fileBuffer, fileName);
        formData.append('userId', userId);
        formData.append('category', category);

        const response = await axios.post(`${this.uploadServiceUrl}/upload`, formData, {
            headers: {
                ...formData.getHeaders(),
                'Authorization': `Bearer ${process.env.UPLOAD_SERVICE_TOKEN}`
            },
            maxContentLength: Infinity,
            maxBodyLength: Infinity
        });

        return response.data;
    }

    // Enregistrer la référence en base
    async saveFileReference(fileData) {
        const { userId, originalName, cdnUrl, fileKey, fileSize, mimeType, category } = fileData;

        return await prisma.file.create({
            data: {
                userId,
                originalName,
                cdnUrl,
                fileKey,
                fileSize,
                mimeType,
                category,
                isActive: true
            }
        });
    }

    // Récupérer les URLs CDN
    async getCdnUrls(fileKeys) {
        if (!Array.isArray(fileKeys)) fileKeys = [fileKeys];

        const files = await prisma.file.findMany({
            where: {
                fileKey: { in: fileKeys },
                isActive: true
            },
            select: {
                id: true,
                originalName: true,
                cdnUrl: true,
                fileKey: true,
                fileSize: true,
                mimeType: true,
                createdAt: true
            }
        });

        // Générer URLs avec transformations si besoin
        return files.map(file => ({
            ...file,
            thumbnailUrl: `${file.cdnUrl}?width=300&height=300&fit=cover`,
            mediumUrl: `${file.cdnUrl}?width=800&height=600&fit=contain`,
            originalUrl: file.cdnUrl
        }));
    }

    // Supprimer un fichier
    async deleteFile(fileKey, userId) {
        // Vérifier les permissions
        const file = await prisma.file.findFirst({
            where: {
                fileKey,
                userId,
                isActive: true
            }
        });

        if (!file) {
            throw new Error('Fichier non trouvé ou permissions insuffisantes');
        }

        // Marquer comme supprimé en base
        await prisma.file.update({
            where: { id: file.id },
            data: { isActive: false, deletedAt: new Date() }
        });

        // Supprimer physiquement du CDN (optionnel)
        try {
            await axios.delete(`${this.uploadServiceUrl}/files/${fileKey}`, {
                headers: {
                    'Authorization': `Bearer ${process.env.UPLOAD_SERVICE_TOKEN}`
                }
            });
        } catch (error) {
            console.warn('Erreur lors de la suppression physique du fichier:', error.message);
        }

        return true;
    }

    // Utilitaires
    generateFileKey(userId, fileType, category) {
        const timestamp = Date.now();
        const random = Math.random().toString(36).substring(2, 15);
        const extension = this.getFileExtension(fileType);

        return `${category}/${userId}/${timestamp}-${random}.${extension}`;
    }

    getContentType(fileType) {
        const types = {
            'jpg': 'image/jpeg',
            'jpeg': 'image/jpeg',
            'png': 'image/png',
            'gif': 'image/gif',
            'webp': 'image/webp',
            'mp4': 'video/mp4',
            'pdf': 'application/pdf',
            'doc': 'application/msword'
        };

        return types[fileType.toLowerCase()] || 'application/octet-stream';
    }

    getFileExtension(mimeType) {
        const extensions = {
            'image/jpeg': 'jpg',
            'image/png': 'png',
            'image/gif': 'gif',
            'image/webp': 'webp',
            'video/mp4': 'mp4',
            'application/pdf': 'pdf'
        };

        return extensions[mimeType] || 'bin';
    }

    getMaxFileSize(category) {
        const sizes = {
            'avatar': 2 * 1024 * 1024, // 2MB
            'ad_image': 5 * 1024 * 1024, // 5MB
            'ad_video': 50 * 1024 * 1024, // 50MB
            'document': 10 * 1024 * 1024 // 10MB
        };

        return sizes[category] || 5 * 1024 * 1024;
    }

    // Statistiques d'utilisation
    async getUserStorageUsage(userId) {
        const result = await prisma.file.aggregate({
            where: {
                userId,
                isActive: true
            },
            _sum: {
                fileSize: true
            }
        });

        return result._sum.fileSize || 0;
    }
};

module.exports = new CdnService();