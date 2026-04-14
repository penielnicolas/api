const { prisma } = require("../../../config/database");

class SupportService {
    async getStats() {
        const totalArticles = await prisma.helpArticle.count();
        const publishedArticles = await prisma.helpArticle.count({
            where: { isPublished: true }
        });
        const draftArticles = await prisma.helpArticle.count({
            where: { isPublished: false }
        });
        const totalViews = await prisma.helpArticle.aggregate({
            _sum: {
                viewCount: true
            }
        });

        const pendingFeedbacks = await prisma.supportTicketFeedback.count({
            where: { status: 'PENDING' }
        });

        return {
            totalArticles,
            publishedArticles,
            draftArticles,
            totalViews: totalViews._sum.viewCount || 0,
            pendingFeedbacks
        };
    };

    async getArticles() {
        return prisma.supportArticle.findMany({
            include: {
                category: true,     // pour récupérer le nom de la catégorie
                author: {          // pour l'auteur (si besoin)
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });
    };

    async getArticleById(id) {
        return await prisma.supportArticle.findUnique({
            where: { id },
            include: { category: true, author: true }
        });
    }

    async createArticle(data, authorId) {
        return await prisma.supportArticle.create({
            data: {
                title: data.title,
                slug: data.title.toLowerCase().replace(/\s+/g, '-'),
                summary: data.summary,
                content: data.content,
                categoryId: data.categoryId,
                authorId,
                status: data.status,
                tags: data.tags || [],
            }
        });
    }

    async updateArticle(id, data) {
        return await prisma.supportArticle.update({
            where: { id },
            data: {
                title: data.title,
                summary: data.summary,
                content: data.content,
                categoryId: data.categoryId,
                status: data.status,
                tags: data.tags || [],
            }
        });
    }

    async getCategories() {
        return prisma.supportCategory.findMany({
            where: { isActive: true },
            include: {
                children: true,
                articles: true // juste pour compter
            },
            orderBy: { order: 'asc' }
        });
    };
};

module.exports = new SupportService();