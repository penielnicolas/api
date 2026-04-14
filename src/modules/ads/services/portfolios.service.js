const { prisma } = require("../../../config/database");

class PortfoliosController {
    async getPortfolios() {
        return await prisma.adsPortfolio.findMany({
            where: { isActive: true },
            include: {
                categories: {
                    include: { category: true }
                }
            }
        })
    };

    async checkHasUserPortfolio(userId) {
        const hasPortfolio = await prisma.adsPortfolio.findUnique({
            where: { userId }
        });
        return hasPortfolio;
    };

    async getUserPortfolio(userId) {
        return await prisma.adsPortfolio.findUnique({
            where: { userId },
            include: {
                categories: {
                    include: { category: true }
                }
            }
        })
    };

    async create() { };
};

module.exports = new PortfoliosController();