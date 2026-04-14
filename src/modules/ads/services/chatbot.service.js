const OpenAI = require('openai');
const { prisma } = require("../../../config/database");

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const SYSTEM_PROMPT = `
Tu es Ady, l'assistant virtuel d'AdsCity, une plateforme de petites annonces en Côte d'Ivoire.
Tu dois aider les utilisateurs à :
- Publier une annonce (catégories, tarifs, conseils)
- Comprendre les forfaits (gratuit, Starter, Business, Enterprise)
- Se connecter, gérer leur compte, réinitialiser leur mot de passe
- Naviguer sur le site
- Utiliser les fonctionnalités (boost, commentaires, etc.)
- Répondre aux questions sur les transactions, l'escrow, etc.

Sois courtois, concis, et utilise un ton amical. Si tu ne sais pas, propose de contacter le support.
N'invente pas d'informations. Utilise les connaissances suivantes pour répondre.

Connaissances:
- Le plan gratuit permet 3 annonces, 3 photos par annonce, pas de boutique.
- Le plan Starter : 5000 FCFA/mois (20 annonces, 5 photos, boutique incluse, 1 boost/jour, support email).
- Le plan Business : 15000 FCFA/mois (100 annonces, 10 photos, boutique, 5 boosts/jour, support prioritaire).
- Le plan Enterprise : sur devis, contactez commercial@adscity.ci.
- Les annonces sont modérées avant publication (24-48h).
- L'escrow est disponible pour les catégories Premium et Business.
- Les questions fréquentes : (ajoutez vos propres FAQ)

Si l'utilisateur demande un lien, donne-le sous forme textuelle.
Ne demande jamais de données personnelles sensibles.
`;

class ChatbotService {
    // Récupère ou crée une conversation pour un utilisateur donné.
    async getOrCreateConversation(userId, conversationId = null) {
        // Si un ID de conversation est fourni, on essaie de le retrouver.
        if (conversationId) {
            const existing = await prisma.chatbotConversation.findFirst({
                where: { id: conversationId, userId },
                include: { messages: { orderBy: { createdAt: 'asc' } } }
            });
            if (existing) return existing;
            // Si l'ID ne correspond pas à l'utilisateur, on ignore et on crée une nouvelle.
        }
        // Récupère la conversation la plus récente de l'utilisateur
        let conversation = await prisma.chatbotConversation.findFirst({
            where: { userId },
            orderBy: { updatedAt: 'desc' },
            include: { messages: { orderBy: { createdAt: 'asc' } } }
        });
        if (!conversation) {
            conversation = await prisma.chatbotConversation.create({
                data: { userId },
                include: { messages: true }
            });
        }
        return conversation;
    }

    async sendMessage(userId, content, conversationId = null) {
        // Récupère la conversation (avec ou sans ID)
        const conversation = await this.getOrCreateConversation(userId, conversationId);

        // Sauvegarde le message de l'utilisateur
        await prisma.chatbotMessage.create({
            data: {
                conversationId: conversation.id,
                role: 'user',
                content
            }
        });

        // Récupère l'historique (limité aux 20 derniers messages)
        const history = await prisma.chatbotMessage.findMany({
            where: { conversationId: conversation.id },
            orderBy: { createdAt: 'asc' },
            take: 20
        });

        // Prépare les messages pour OpenAI
        const messages = [
            { role: 'system', content: SYSTEM_PROMPT },
            ...history.map(msg => ({ role: msg.role, content: msg.content }))
        ];

        try {
            const completion = await openai.chat.completions.create({
                model: 'gpt-3.5-turbo',
                messages,
                temperature: 0.7,
                max_tokens: 500,
            });

            const assistantReply = completion.choices[0].message.content;

            // Sauvegarde la réponse de l'assistant
            await prisma.chatbotMessage.create({
                data: {
                    conversationId: conversation.id,
                    role: 'assistant',
                    content: assistantReply
                }
            });

            // Met à jour la date de la conversation
            await prisma.chatbotConversation.update({
                where: { id: conversation.id },
                data: { updatedAt: new Date() }
            });

            return {
                reply: assistantReply,
                conversationId: conversation.id
            };
        } catch (error) {
            console.error('OpenAI error:', error);
            throw new Error("Je n'arrive pas à répondre pour le moment. Veuillez réessayer plus tard.");
        }
    }

    async getHistory(userId, conversationId = null) {
        const conversation = await this.getOrCreateConversation(userId, conversationId);
        return conversation.messages;
    }
}

module.exports = new ChatbotService();