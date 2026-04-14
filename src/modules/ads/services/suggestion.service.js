const { prisma } = require("../../../config/database");

class SuggestionService {
    async get(q, lang = 'fr', includeSubcategories = 'true', req) {
        const categories = await prisma.adCategory.findMany({
            where: { parentId: null },
            include: {
                children: true
            }
        });

        const suggestions = [];

        // Parcourir chaque catégorie
        for (const category of categories) {
            const catTitle = category.name.toLowerCase();
            const catSlug = category.slug.toLowerCase();
            const catName = category.name;
            const catImage = category.image;

            // Vérifier si la catégorie correspond à la recherche (nom ou slug)
            if (catTitle.includes(q) || catSlug.includes(q)) {
                suggestions.push({
                    id: category.id,
                    name: catName,
                    category: catName,
                    subcategory: '',
                    displayCategory: null,
                    image: catImage,
                    type: 'category',
                });
            }

            // Vérifier les sous-catégories si demandé
            if (includeSubcategories === 'true') {
                for (const subcat of category.children) {
                    const subcatTitle = subcat.name.toLowerCase();
                    const subcatSlug = subcat.slug.toLowerCase();
                    const subcatName = subcat.name;

                    // Vérifier si la sous-catégorie correspond à la recherche (nom ou slug)
                    if (subcatTitle.includes(q) || subcatSlug.includes(q)) {
                        suggestions.push({
                            id: subcat.id,
                            name: subcatName,
                            category: catName,
                            subcategory: subcatName,
                            displayCategory: catName,
                            image: catImage,
                            type: 'subcategory',
                        });
                    }
                }
            }
        }

        return {
            success: true,
            suggestionsLength: suggestions.length,
            suggestions: suggestions
        }
    }

};

module.exports = new SuggestionService();