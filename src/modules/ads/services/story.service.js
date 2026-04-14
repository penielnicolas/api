const { prisma } = require("../../../config/database");
const { uploadFile } = require("../../uploads/uploads.service");

const STORY_TTL_HOURS = 24;

class StoryService {
    // ── Feed stories (actives, non expirées) ───────────────────
    // Retourne les stories des utilisateurs suivis + les siennes
    async getFeedStories(viewerId) {
        const now = new Date();

        const stories = await prisma.adStory.findMany({
            where: {
                expiresAt: { gt: now },
            },
            include: {
                author: { select: { id: true, firstName: true, lastName: true, avatar: true } },
                pollOptions: {
                    include: {
                        _count: { select: { votes: true } },
                        votes: { select: { id: true } },
                    },
                },
                ad: { select: { id: true, details: true, category: true, subcategory: true } },
                views: {
                    where: { viewerId },
                    select: { id: true }
                },
                reactions: {
                    select: { userId: true, emoji: true }
                },
                _count: { select: { views: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        // Enrichir avec les flags vus / votés
        return stories.map(story => ({
            ...story,
            isViewed: story.views.length > 0,
            pollOptions: story.pollOptions.map(opt => ({
                ...opt,
                voteCount: opt._count.votes,
                hasVoted: opt.votes.length > 0,
            })),
        }));
    }

    // ── Stories d'un auteur spécifique ────────────────────────
    async getAuthorStories(authorId, viewerId) {
        const now = new Date();

        const stories = await prisma.adStory.findMany({
            where: { authorId, expiresAt: { gt: now } },
            include: {
                author: { select: { id: true, firstName: true, lastName: true, avatar: true } },
                pollOptions: {
                    include: {
                        _count: { select: { votes: true } },
                        votes: { where: { voterId: viewerId }, select: { id: true } },
                    },
                },
                ad: { select: { id: true, details: true } },
                views: { where: { viewerId }, select: { id: true } },
                _count: { select: { views: true } },
            },
            orderBy: { createdAt: 'asc' },
        });

        return stories.map(story => ({
            ...story,
            isViewed: story.views.length > 0,
        }));
    }

    // ── Marquer comme vue ──────────────────────────────────────
    async markViewed(storyId, viewerId) {
        const story = await prisma.adStory.findFirst({
            where: { id: storyId, expiresAt: { gt: new Date() } },
        });
        if (!story) throw new Error('Story introuvable ou expirée');
        if (story.authorId === viewerId) return; // ne pas compter sa propre vue

        await prisma.adStoryView.create({
            data: { storyId, viewerId },
        }).catch(() => { });

        return true;
    }

    // ── Voter dans un sondage ─────────────────────────────────
    async votePoll(userId, storyId, optionId) {
        // Vérifier que la story existe, est active, a un sondage et n'est pas expirée
        const story = await prisma.adStory.findFirst({
            where: {
                id: storyId,
                hasPoll: true,
                expiresAt: { gt: new Date() },
            },
            include: {
                pollOptions: true,
            },
        });
        if (!story) throw new Error('Story introuvable ou sondage expiré');

        // Vérifier que l'option appartient bien à la story
        const option = story.pollOptions.find(opt => opt.id === optionId);
        if (!option) throw new Error('Option invalide');

        // Vérifier si l'utilisateur a déjà voté pour cette story (toutes options confondues)
        const existingVote = await prisma.adStoryPollVote.findFirst({
            where: {
                voterId: userId,
                option: { storyId: story.id },
            },
        });
        if (existingVote) throw new Error('Vous avez déjà voté pour cette story');

        // Créer le vote
        await prisma.adStoryPollVote.create({
            data: {
                optionId: option.id,
                voterId: userId,
            },
        });

        // Retourner les résultats actualisés (nombre de votes par option)
        const results = await prisma.adStoryPollOption.findMany({
            where: { storyId: story.id },
            include: {
                _count: {
                    select: { votes: true },
                },
            },
        });

        return results.map(opt => ({
            id: opt.id,
            label: opt.label,
            voteCount: opt._count.votes,
        }));
    }

    // ── Supprimer (auteur seulement) ──────────────────────────
    async deleteStory(storyId, userId) {
        const story = await prisma.adStory.findFirst({
            where: { id: storyId, authorId: userId },
        });
        if (!story) throw new Error('Story introuvable ou non autorisée');

        await prisma.adStory.delete({ where: { id: storyId } });
    }

    // ═════════════════════════════════════════════════════════════
    // CLEAN EXPIRED STORIES — Job cron (toutes les heures)
    // ═════════════════════════════════════════════════════════════
    async cleanExpiredStories() {
        const result = await prisma.adStory.deleteMany({
            where: { expiresAt: { lt: new Date() } },
        })
        console.log(`[stories] Nettoyage : ${result.count} stories expirées supprimées`)
        return result.count
    };

    // ── Créer une story ────────────────────────────────────────
    async createStory(userId, file, payload) {
        const {
            caption,
            adId,
            poll,
            textContent,
            bgColor,
            type
        } = payload;

        let mediaUrl = null;
        let mediaType = null;

        let hasPoll = false;
        let pollOptionsData = [];

        // 🎯 IMAGE / VIDEO
        if (!['text', 'poll'].includes(type)) {
            if (!file) throw new Error('Média obligatoire');

            mediaType = file.mimetype.startsWith('video/')
                ? 'video'
                : 'image';

            const uploaded = await uploadFile(file, `stories/${userId}`);
            mediaUrl = uploaded.url;
        }

        // 🎯 TEXTE
        if (type === 'text') {
            if (!textContent?.trim()) {
                throw new Error('Texte requis');
            }
        }

        // 🎯 POLL ✅ FIX
        if (type === 'poll') {
            pollOptionsData = Array.isArray(poll)
                ? poll.map(l => l.trim()).filter(Boolean)
                : [];

            if (pollOptionsData.length < 2) {
                throw new Error('Un sondage nécessite au moins 2 options');
            }

            hasPoll = true; // 🔥 IMPORTANT
        }

        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + STORY_TTL_HOURS);

        // Validation annonce
        if (adId) {
            const ad = await prisma.ad.findFirst({
                where: { id: adId, userId }
            });

            if (!ad) throw new Error('Annonce non autorisée');
        }

        const story = await prisma.adStory.create({
            data: {
                authorId: userId,
                type,

                mediaUrl,
                mediaType,

                textContent: type === 'text' ? textContent : null,

                // 👉 poll peut aussi avoir un bg !
                bgColor: ['text', 'poll'].includes(type)
                    ? (bgColor || '#000')
                    : null,

                caption: caption?.trim() || null,
                adId: adId || null,
                expiresAt,

                hasPoll,

                pollOptions: hasPoll
                    ? {
                        create: pollOptionsData.map(label => ({ label }))
                    }
                    : undefined,
            },
            include: {
                author: {
                    select: { id: true, firstName: true, lastName: true, avatar: true }
                },
                pollOptions: true,
                ad: { select: { id: true, details: true } },
            },
        });

        return story;
    }

    async reactToStory({ userId, storyId, emoji }) {
        const allowed = ['❤️', '🔥', '😂', '😮', '👏'];

        if (!allowed.includes(emoji)) {
            throw new Error('Réaction invalide');
        }

        return prisma.adStoryReaction.upsert({
            where: {
                storyId_userId: {
                    storyId,
                    userId
                }
            },
            update: { emoji },
            create: {
                storyId,
                userId,
                emoji
            }
        });
    }
}

module.exports = new StoryService();