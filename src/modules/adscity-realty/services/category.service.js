const categories = require("../data");

class CategoryService {
    async getCategories() {
        // const baseUrl = `${req.protocol}://${req.get('host')}`;
        // const categoriesWithImages = categories.map(category => {
        //     // Format les enfants avec image complète
        //     const formattedChildren = category.children.map(child => ({
        //         ...child,
        //         image: child.image
        //             ? `${baseUrl}/public/images/categories/${category.slug}/${child.image}`
        //             : null
        //     }));
        //     return {
        //         ...category,
        //         image: category.image ? `${baseUrl}/public/images/realty/${category.image}` : null,
        //         children: formattedChildren
        //     };
        // });
        return categories;
    };
};

module.exports = new CategoryService();