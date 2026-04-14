const { prisma } = require("../../../config/database");

class SupportService {
    async getSections() {
        return prisma.helpSection.findMany({
            where: { isActive: true },
            include: {
                topics: {
                    where: { isActive: true },
                    select: {
                        id: true,
                        title: true,
                        slug: true,
                        description: true,
                        _count: {
                            select: { articles: { where: { isPublished: true } } }
                        }
                    },
                    orderBy: { sortOrder: 'asc' }
                }
            },
            orderBy: { sortOrder: 'asc' }
        });
    }

    async getSectionBySlug(sectionSlug) {
        return prisma.helpSection.findFirst({
            where: {
                slug: sectionSlug,
                isActive: true,
            },
            include: {
                topics: {
                    where: { isActive: true },
                    select: {
                        id: true,
                        title: true,
                        slug: true,
                        description: true,
                        _count: {
                            select: { articles: { where: { isPublished: true } } }
                        }
                    },
                    orderBy: { sortOrder: 'asc' }
                }
            },
        });
    };

    async getSectionWithTopics(slug) {
        return prisma.helpSection.findFirst({
            where: {
                slug,
                isActive: true
            },
            include: {
                topics: {
                    where: { isActive: true },
                    include: {
                        articles: {
                            where: { isPublished: true },
                            select: {
                                id: true,
                                title: true,
                                slug: true,
                                excerpt: true,
                                viewCount: true,
                                createdAt: true
                            },
                            orderBy: { createdAt: 'desc' },
                            take: 5
                        }
                    },
                    orderBy: { sortOrder: 'asc' }
                }
            }
        });
    }

    async getTopicWithArticles(slug) {
        return prisma.helpTopic.findFirst({
            where: {
                slug,
                isActive: true
            },
            include: {
                section: {
                    select: {
                        id: true,
                        name: true,
                        slug: true
                    }
                },
                articles: {
                    where: { isPublished: true },
                    select: {
                        id: true,
                        title: true,
                        slug: true,
                        excerpt: true,
                        viewCount: true,
                        helpfulCount: true,
                        createdAt: true,
                        updatedAt: true
                    },
                    orderBy: { viewCount: 'desc' }
                }
            }
        });
    }

    async searchArticles({ search, sectionSlug, topicSlug, limit, page }) {
        const skip = (page - 1) * limit;

        const where = {
            isPublished: true
        };

        if (search) {
            where.OR = [
                { title: { contains: search, mode: 'insensitive' } },
                { content: { contains: search, mode: 'insensitive' } },
                { excerpt: { contains: search, mode: 'insensitive' } }
            ];
        }

        if (sectionSlug) {
            where.section = { slug: sectionSlug };
        }

        if (topicSlug) {
            where.topic = { slug: topicSlug };
        }

        const [articles, total] = await Promise.all([
            prisma.helpArticle.findMany({
                where,
                include: {
                    section: {
                        select: { name: true, slug: true, icon: true }
                    },
                    topic: {
                        select: { title: true, slug: true }
                    }
                },
                orderBy: { viewCount: 'desc' },
                skip,
                take: limit
            }),
            prisma.helpArticle.count({ where })
        ]);

        return { articles, total };
    }

    async getArticleById(id) {
        return prisma.helpArticle.findFirst({
            where: {
                OR: [
                    { id },
                    { slug: id }
                ],
                isPublished: true
            },
            include: {
                section: {
                    select: { name: true, slug: true }
                },
                topic: {
                    select: { title: true, slug: true }
                }
            }
        });
    }

    async incrementArticleViews(id) {
        return prisma.helpArticle.update({
            where: { id },
            data: { viewCount: { increment: 1 } }
        });
    }

    async incrementTopicViews(id) {
        return prisma.helpTopic.update({
            where: { id },
            data: { viewCount: { increment: 1 } }
        });
    }
}

module.exports = new SupportService();