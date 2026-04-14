const { prisma } = require("../../../config/database");

class FeedbackService {
    async addArticleFeedback(articleId, userId, helpful, comment = null) {
        // Vérifier si l'utilisateur a déjà donné son feedback
        const existingFeedback = await prisma.articleFeedback.findUnique({
            where: {
                userId_articleId: {
                    userId,
                    articleId
                }
            }
        });

        if (existingFeedback) {
            throw new Error('Vous avez déjà donné votre feedback pour cet article');
        }

        // Enregistrer le feedback
        const feedback = await prisma.articleFeedback.create({
            data: {
                articleId,
                userId,
                helpful,
                comment
            }
        });

        // Mettre à jour les compteurs de l'article
        const updateData = helpful
            ? { helpfulCount: { increment: 1 } }
            : { notHelpfulCount: { increment: 1 } };

        await prisma.helpArticle.update({
            where: { id: articleId },
            data: updateData
        });

        return feedback;
    }
};

module.exports = new FeedbackService();