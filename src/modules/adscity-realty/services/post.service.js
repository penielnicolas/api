const { prisma } = require("../../../config/database");

class PostService {
    async getFilters({ city, category, subCategory, priceFrom }) {
        return await prisma
    };
};

module.exports = new PostService();