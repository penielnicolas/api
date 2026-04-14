const fs = require('fs');
const path = require('path');
const { prisma } = require("../../../config/database");

class CategoryService {
    async getCategories(req) {
        const categories = await prisma.adCategory.findMany({
            where: { parentId: null },
            include: { children: true },
            orderBy: { name: 'asc' }
        });


        // Sous-catégories à part si besoin
        const subcategories = await prisma.adCategory.findMany({
            where: {
                parentId: {
                    in: categories.map(cat => cat.id)
                }
            },
            include: {
                children: true,
            }
        });

        return {
            success: true,
            data: categories,
            children: subcategories,
            catsCount: categories.length,
            subcatsCount: subcategories.length
        }
    };

    async getCategoryFields(id) {
        const category = await prisma.adCategory.findUnique({
            where: { id },
            select: { id: true, name: true, formSchema: true }
        });

        if (!category) throw new Error('Catégorie non trouvée');

        return {
            success: true,
            data: category.formSchema || { fields: [] }
        }
    };

    async getCategoryBySlug(slug, req) {

        // Get category with its subcategories in a single query
        const category = await prisma.adCategory.findUnique({
            where: {
                slug: slug,
                isActive: true // ✅ Seulement les catégories actives
            },
            include: {
                children: {
                    where: { isActive: true }, // ✅ Seulement les sous-catégories actives
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        image: true,
                        // description: true
                    }
                },
                parent: {
                    select: {
                        id: true,
                        name: true,
                        slug: true
                    }
                }
            }
        });

        if (!category) {
            throw new Error('Catégorie non trouvée');
        }

        return { success: true, category }
    };

    async getSubcategoryBySlug(subcategory) {

        // Récupérer la sous-catégorie avec son parent
        const subcat = await prisma.adCategory.findUnique({
            where: {
                slug: subcategory,
                parentId: { not: null } // S'assurer que c'est bien une sous-catégorie
            },
            include: {
                parent: {
                    select: {
                        id: true,
                        name: true,
                        slug: true
                    }
                }
            }
        });

        if (!subcat) {
            throw new Error('Sous-catégorie non trouvée');
        }

        return { success: true, data }
    };

    async getCategoryByImageName(imageName, res) {
        const imagePath = path.join(__dirname, '../public/images/categories', imageName);

        await fs.access(imagePath);

        // Headers CORS pour les images
        res.header('Access-Control-Allow-Origin', '*');
        res.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
        res.header('Cross-Origin-Resource-Policy', 'cross-origin');

        // Déterminer le type MIME
        const ext = path.extname(imageName).toLowerCase();
        const mimeTypes = {
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.gif': 'image/gif',
            '.webp': 'image/webp',
            '.svg': 'image/svg+xml'
        };

        const mimeType = mimeTypes[ext] || 'application/octet-stream';

        // Définir les en-têtes de cache
        res.set({
            'Content-Type': mimeType,
            'Cache-Control': 'public, max-age=86400', // Cache pendant 24h
            'ETag': `"${imageName}"`,
            'Last-Modified': new Date().toUTCString()
        });

        return { success: true, image: imagePath };
    };

    async getCategoryAndSubcategoryNames(categoryId, subcategorySlug) {
        console.log("categoryId ", categoryId)
        // Vérifier d'abord la sous-catégorie avec sa parenté
        const subcategory = await prisma.adCategory.findFirst({
            where: {
                slug: subcategorySlug,
                // level: 2 // S'assurer que c'est une sous-catégorie
            },
            include: {
                parent: {
                    select: {
                        id: true,
                        name: true,
                        slug: true
                    }
                }
            }
        });

        console.log("subcategory ", subcategory.parentId)

        if (!subcategory) {
            throw new Error('Sous-catégorie non trouvée');
        }

        // Vérifier que le parent correspond à la catégorie demandée
        if (subcategory.parentId === categoryId) {
            throw new Error('Cette sous-catégorie ne fait pas partie de la catégorie spécifiée');
        }

        return {
            success: true,
            category: subcategory.parent,
            subcategory: {
                id: subcategory.id,
                name: subcategory.name,
                slug: subcategory.slug
            }
        }
    };
};

module.exports = new CategoryService();