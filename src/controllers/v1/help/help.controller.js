const { prisma } = require("../../../config/database");
const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");

exports.getSections = catchAsync(async (req, res, next) => {
    const sections = await prisma.helpSection.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        select: {
            id: true,
            slug: true,
            name: true,
            description: true,
            icon: true,
            _count: {
                select: {
                    articles: {
                        where: { isPublished: true }
                    }
                }
            }
        }
    });

    // CORRECTION: length au lieu de lenght
    if (sections.length === 0) {
        return next(new AppError("Aucune section d'aide trouvée", 404));
    }

    // AJOUT: Renvoyer la réponse
    res.status(200).json({
        success: true,
        message: "Sections récupérées avec succès",
        data: sections
    });
});

exports.getSectionBySlug = catchAsync(async (req, res, next) => {
    const { slug } = req.params;  
    const section = await prisma.helpSection.findFirst({
        where: {
            slug: slug,
            isActive: true
        },
        include: {
            topics: {
                where: { isActive: true },
                orderBy: { sortOrder: 'asc' },
                select: {
                    id: true,
                    title: true,
                    slug: true,
                    description: true,
                    _count: {
                        select: {
                            articles: {
                                where: { isPublished: true }
                            }
                        }
                    }
                }
            },
            articles: {
                where: { isPublished: true },
                orderBy: { viewCount: 'desc' },
                take: 10,
                select: {
                    id: true,
                    title: true,
                    slug: true,
                    excerpt: true,
                    category: true,
                    viewCount: true,
                    helpfulCount: true,
                    createdAt: true,
                    topic: {
                        select: {
                            title: true,
                            slug: true
                        }
                    }
                }
            }
        }
    });

    // AJOUT: Vérifier si la section existe
    if (!section) {
        return next(new AppError("Section non trouvée", 404));
    }

    // AJOUT: Renvoyer la réponse
    res.status(200).json({
        success: true,
        message: "Section récupérée avec succès",
        data: section
    });
});

exports.getArticle = catchAsync(async (req, res, next) => {
    const { slug } = req.params;

    const article = await prisma.helpArticle.findFirst({
        where: {
            slug: slug,
            isPublished: true
        },
        include: {
            section: {
                select: {
                    id: true,
                    slug: true,
                    name: true
                }
            },
            topic: {
                select: {
                    id: true,
                    title: true,
                    slug: true
                }
            },
            author: {
                select: {
                    id: true,
                    firstName: true,
                    lastName: true
                }
            }
        }
    });

    // AJOUT: Vérifier si l'article existe
    if (!article) {
        return next(new AppError("Article non trouvé", 404));
    }

    // Incrémenter le compteur de vues
    await prisma.helpArticle.update({
        where: { id: article.id },
        data: { viewCount: { increment: 1 } }
    });

    // AJOUT: Renvoyer la réponse
    res.status(200).json({
        success: true,
        message: "Article récupéré avec succès",
        data: article
    });
});

exports.getTopicArticles = catchAsync(async (req, res, next) => {
    const { slug } = req.params;

    const topic = await prisma.helpTopic.findFirst({
        where: {
            slug: slug,
            isActive: true
        },
        include: {
            section: {
                select: {
                    id: true,
                    slug: true,
                    name: true
                }
            },
            articles: {
                where: { isPublished: true },
                orderBy: { viewCount: 'desc' },
                select: {
                    id: true,
                    title: true,
                    slug: true,
                    excerpt: true,
                    category: true,
                    viewCount: true,
                    helpfulCount: true,
                    createdAt: true
                }
            }
        }
    });

    // AJOUT: Vérifier si le topic existe
    if (!topic) {
        return next(new AppError("Catégorie non trouvée", 404));
    }

    // AJOUT: Renvoyer la réponse
    res.status(200).json({
        success: true,
        message: "Articles de la catégorie récupérés avec succès",
        data: topic
    });
});

exports.searchArticles = catchAsync(async (req, res, next) => {
    // CORRECTION: Récupérer query depuis req.query
    const { q: query } = req.query;

    // AJOUT: Vérifier la présence d'une requête
    if (!query || query.trim() === '') {
        return next(new AppError("Veuillez fournir un terme de recherche", 400));
    }

    const articles = await prisma.helpArticle.findMany({
        where: {
            isPublished: true,
            OR: [
                { title: { contains: query, mode: 'insensitive' } },
                { content: { contains: query, mode: 'insensitive' } },
                { excerpt: { contains: query, mode: 'insensitive' } }
            ]
        },
        include: {
            section: {
                select: {
                    slug: true,
                    name: true
                }
            },
            topic: {
                select: {
                    slug: true,
                    title: true
                }
            }
        },
        orderBy: { viewCount: 'desc' },
        take: 20
    });

    // AJOUT: Renvoyer la réponse
    res.status(200).json({
        success: true,
        message: "Résultats de recherche récupérés avec succès",
        data: articles,
        meta: {
            query: query,
            count: articles.length
        }
    });
});

exports.sendFeedback = catchAsync(async (req, res, next) => {
    const { articleId } = req.params;
    const { isHelpful } = req.body;

    // AJOUT: Vérifier la présence des données
    if (typeof isHelpful !== 'boolean') {
        return next(new AppError("Le champ isHelpful est requis et doit être un booléen", 400));
    }

    try {
        const updatedArticle = await prisma.helpArticle.update({
            where: { id: articleId },
            data: {
                helpfulCount: isHelpful ? { increment: 1 } : undefined,
                notHelpfulCount: !isHelpful ? { increment: 1 } : undefined
            }
        });

        // AJOUT: Renvoyer la réponse
        res.status(200).json({
            success: true,
            message: "Feedback enregistré avec succès",
            data: {
                helpfulCount: updatedArticle.helpfulCount,
                notHelpfulCount: updatedArticle.notHelpfulCount
            }
        });
    } catch (error) {
        if (error.code === 'P2025') {
            return next(new AppError("Article non trouvé", 404));
        }
        throw error;
    }
});