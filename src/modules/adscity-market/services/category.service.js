const { prisma } = require("../../../config/database");

class CategoryService {
    async getCategories() {
        const categories = await prisma.marketCategory.findMany({
            where: { isActive: true },
            orderBy: { level: 'asc' }
        });

        return this.buildCategoryTree(categories);
    }

    async getSubCategoriesBySlug(slug) {
        const parentCategory = await prisma.marketCategory.findUnique({
            where: { slug, isActive: true }
        });
        if (!parentCategory) {
            throw new Error('Category not found');
        }
        const subCategories = await prisma.marketCategory.findMany({
            where: { parentId: parentCategory.id, isActive: true },
            orderBy: { level: 'asc' }
        });
        return subCategories;
    }

    buildCategoryTree(categories) {
        const map = {};
        const tree = [];

        // 1️⃣ Initialisation
        for (const cat of categories) {
            map[cat.id] = { ...cat, children: [] };
        }

        // 2️⃣ Construction arbre
        for (const cat of categories) {
            if (cat.parentId) {
                map[cat.parentId]?.children.push(map[cat.id]);
            } else {
                tree.push(map[cat.id]);
            }
        }

        return tree;
    }
}

module.exports = new CategoryService();
