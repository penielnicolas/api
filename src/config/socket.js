const { Server } = require('socket.io');
const { prisma } = require('./database');

const initSocket = (server) => {
    const io = new Server(server, {
        cors: {
            origin: ["http://192.168.31.252:8081", "exp://192.168.31.252:8081", "http://localhost:3000"],
            methods: ["GET", "POST"],
            credentials: true,
        },
        connectionStateRecovery: {
            maxDisconnectionDuration: 2 * 60 * 1000, // 2 minutes
            skipMiddlewares: true,
        }
    });

    // Middleware d'authentification Socket.io
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth.token || socket.handshake.headers.token;

            if (!token) {
                return next(new Error('Token d\'authentification manquant'));
            }

            // Vérification de la session dans la base centrale
            const session = await prisma.session.findUnique({
                where: { token },
                include: { user: true },
            });

            // Validation de la session
            if (!session || session.expiresAt < new Date()) {
                res.clearCookie('adscity.sid', {
                    domain: process.env.NODE_ENV === 'development' ? 'localhost' : '.adscity.net',
                    path: '/',
                });
                return next(new AppError('Session expirée ou invalide', 401));
            };

            // Vérification que le service actuel est autorisé
            // const currentService = getServiceFromHost(req.headers.host);
            // if (!session.services.includes(currentService)) {
            //     return next(new AppError('Service non autorisé', 403));
            // }

            req.user = session.user;
            req.session = session;
            next();
        } catch (error) {
            console.error('❌ Erreur auth Socket.io:', error);
            next(new Error('Authentification invalide'));
        }
    });

    io.on("connection", (socket) => {
        console.log("🟢 Nouveau client connecté :", socket.id, "User:", socket.userId);

        // Rejoindre la room de l'utilisateur pour les notifications
        socket.join(`user_${socket.userId}`);

        // Événement pour rejoindre une conversation
        socket.on("join_conversation", (conversationId) => {
            if (!conversationId) return;

            socket.join(`conversation_${conversationId}`);
            console.log(`📍 User ${socket.userId} a rejoint la conversation ${conversationId}`);

            // Notifier les autres participants
            socket.to(`conversation_${conversationId}`).emit('user_joined', {
                userId: socket.userId,
                conversationId: conversationId,
                timestamp: new Date().toISOString()
            });
        });

        // Événement pour quitter une conversation
        socket.on("leave_conversation", (conversationId) => {
            if (!conversationId) return;

            socket.leave(`conversation_${conversationId}`);
            console.log(`📍 User ${socket.userId} a quitté la conversation ${conversationId}`);
        });

        // Événement pour les messages (optionnel - backup)
        socket.on("send_message", async (data) => {
            try {
                if (!data.conversationId || !data.message) {
                    return socket.emit('error', { message: 'Données manquantes' });
                }

                // Vérifier que l'utilisateur a accès à cette conversation
                const conversation = await prisma.conversation.findFirst({
                    where: {
                        id: data.conversationId,
                        OR: [
                            { buyerId: socket.userId },
                            { sellerId: socket.userId }
                        ]
                    }
                });

                if (!conversation) {
                    return socket.emit('error', { message: 'Accès non autorisé' });
                }

                // Diffuser le message
                io.to(`conversation_${data.conversationId}`).emit("receive_message", {
                    ...data,
                    userId: socket.userId,
                    timestamp: new Date().toISOString()
                });

            } catch (error) {
                console.error('❌ Erreur socket send_message:', error);
                socket.emit('error', { message: 'Erreur lors de l\'envoi du message' });
            }
        });

        // Événement pour les messages lus
        socket.on("mark_as_read", async (data) => {
            try {
                const { messageId, conversationId } = data;

                if (!messageId || !conversationId) return;

                // Marquer le message comme lu dans la base
                await prisma.message.updateMany({
                    where: {
                        id: messageId,
                        conversationId: conversationId,
                        userId: { not: socket.userId }, // Seulement les messages des autres
                        readAt: null
                    },
                    data: {
                        readAt: new Date(),
                        status: 'READ'
                    }
                });

                // Notifier l'expéditeur que son message a été lu
                socket.to(`conversation_${conversationId}`).emit('message_read', {
                    messageId: messageId,
                    readBy: socket.userId,
                    readAt: new Date().toISOString()
                });

            } catch (error) {
                console.error('❌ Erreur mark_as_read:', error);
            }
        });

        // Gestion de la déconnexion
        socket.on("disconnect", (reason) => {
            console.log("🔴 Client déconnecté :", socket.id, "User:", socket.userId, "Raison:", reason);

            // Quitter toutes les rooms de conversation
            const rooms = Array.from(socket.rooms);
            rooms.forEach(room => {
                if (room.startsWith('conversation_')) {
                    socket.to(room).emit('user_left', {
                        userId: socket.userId,
                        timestamp: new Date().toISOString()
                    });
                }
            });
        });

        // Gestion des erreurs
        socket.on("error", (error) => {
            console.error('❌ Erreur socket:', error);
        });
    });

    // Stocker l'instance io dans l'app
    io.app = server;

    return io;
};

module.exports = initSocket;