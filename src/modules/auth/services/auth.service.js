const { v4: uuidv4 } = require('uuid');
const { checkCaptcha } = require("../../../middlewares/auth");
const {
    comparePassword,
    hashPassword,
    generateOtpCode,
    generateVerificationToken
} = require("../../../utils/jwt");
const deviceService = require("./device.service");
const sessionService = require("./session.service");
const emailService = require('./email.service');
const userActivityService = require('./user.service');
const { prisma } = require('../../../config/database');

class AuthService {
    async signinWithEmailOrPhone(emailOrPhone, password, rememberMe, deviceInfo, deviceFingerprint, req, res) {
        // ✅ Validation du deviceFingerprint
        if (!deviceFingerprint || !deviceFingerprint.hash) {
            throw new Error('Fingerprint de l\'appareil requis pour la sécurité');
        }

        // ✅ RECHERCHE: Chercher dans Email et Phone tables
        const user = await prisma.user.findFirst({
            where: {
                OR: [
                    { emails: { some: { email: emailOrPhone, isLoginAllowed: true } } },
                    { phones: { some: { phone: emailOrPhone } } }
                ]
            },
            include: {
                emails: {
                    where: {
                        email: emailOrPhone
                    }
                },
                phones: {
                    where: {
                        phone: emailOrPhone
                    }
                }
            }
        })
        if (!user) throw new Error('Identifiants invalides');

        // Vérification mot de passe
        const isValidPassword = await comparePassword(password, user.password);
        if (!isValidPassword) {
            throw new Error('Identifiants invalides');
        }

        // 🔐 Vérifier le fingerprint
        const deviceAnalysis = await deviceService.analyzeDeviceFingerprint(user.id, deviceFingerprint, deviceInfo);

        // Si l'appareil est bloqué, refuser la connexion
        if (deviceAnalysis.isBlocked) {
            throw new Error('Appareil bloqué pour des raisons de sécurité');
        }

        // Reset sécurité + mise à jour
        await prisma.user.update({
            where: { id: user.id },
            data: {
                lockUntil: null,
                lastLogin: new Date(),
                loginCount: { increment: 1 }
            },
        });

        const token = uuidv4();
        const expiryDays = rememberMe ? 30 : 7;
        const expiry = new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000);

        // 🛡️ CRÉATION/MAJ DU DEVICE FINGERPRINT
        const deviceRecord = await deviceService.upsertDeviceFingerprint(user.id, deviceFingerprint, deviceInfo, deviceAnalysis);

        // 🛡️ Création de session avec gestion des sessions concurrentes
        const sessionResult = await sessionService.createSession(
            user.id,
            deviceInfo,
            token,
            expiry,
            deviceRecord.id
        );

        const { session, strategy, isNewDevice, activeSessionsCount } = sessionResult;

        // 🛡️ Analyse de confiance du device
        const deviceTrust = await deviceService.analyzeDeviceTrust(user.id, session, deviceRecord);

        // 🛡️ Détection d'activités suspectes
        const securityAlerts = await sessionService.detectSuspiciousActivity(user.id, session, deviceRecord);

        // 🍪 Création du cookie pour le développement LOCAL
        res.cookie('adscity.sid', token, {
            httpOnly: true,
            secure: false, // FALSE en local
            sameSite: 'lax', // 'lax' fonctionne bien en local
            domain: undefined, // ⚠️ IMPORTANT: pas de domaine en local
            // OU domain: 'localhost', // Mais undefined est mieux
            maxAge: expiry,
            path: '/',
        });


        // 🍪 Création du cookie partagé entre sous-domaines
        // res.cookie('adscity.sid', token, {
        //     httpOnly: true,
        //     secure: process.env.NODE_ENV === 'production',
        //     sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        //     domain: process.env.NODE_ENV === 'production' ? '.adscity.net' : 'localhost',
        //     maxAge: expiry * 24 * 60 * 60 * 1000,
        // });

        // Log d'activité avec alertes de sécurité
        await userActivityService.log(
            user.id,
            'SIGNIN',
            `Connexion réussie - ${strategy?.name} - Device: ${deviceRecord.fingerprintHash.substring(0, 8)}`,
            req,
            {
                strategy,
                deviceTrust,
                securityAlerts,
                deviceFingerprint: deviceRecord.fingerprintHash,
                trustScore: deviceRecord.trustScore,
                activeSessionsBefore: activeSessionsCount
            }
        );

        // Préparer la réponse
        const response = {
            success: true,
            message: 'Connexion réussie',
            user: {
                id: user.id,
                email: user.emails?.[0]?.email,
                firstName: user.firstName,
                lastName: user.lastName
            },
            session: {
                token: token,
                expiresAt: expiry,
                deviceType: session?.deviceType,
                isNewDevice: isNewDevice
            },
            security: {
                alerts: [...securityAlerts],
                deviceTrust: deviceTrust,
                strategy: strategy,
                deviceFingerprint: deviceRecord.fingerprintHash,
                trustScore: deviceRecord.trustScore,
                requiresVerification: deviceAnalysis.requiresVerification
            }
        };

        // Si c'est un nouveau device avec faible confiance, proposer la vérification
        if (isNewDevice && deviceTrust.trustScore < 50) {
            response.security.verificationRequired = true;
            response.security.verificationMethods = ['email', 'sms'];

            // Générer un code de vérification
            const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
            await prisma.otp.create({
                data: {
                    userId: user.id,
                    code: verificationCode.toString(),
                    type: 'NEW_DEVICE',
                    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
                    metadata: {
                        sessionId: session.id,
                        deviceFingerprint: deviceRecord.fingerprintHash,
                        device: session.deviceType,
                        ip: session.ipAddress
                    }
                }
            });
            // Envoyer le code par email/SMS
            await this.sendVerificationCode(user, verificationCode, session, deviceRecord);
        }

        return response;
    };

    async createUser(signupData, req) {
        const {
            email,
            password,
            phoneNumber,
            firstName,
            lastName,
        } = signupData;
        // ✅ Vérification des doublons dans Email et Phone uniquement
        const [existingEmail, existingPhone] = await Promise.all([
            prisma.userEmail.findUnique({
                where: { email: email }
            }),
            prisma.userPhone.findUnique({
                where: { phone: phoneNumber }
            })
        ]);

        if (existingEmail && existingPhone) {
            throw new Error("Cette adresse email et ce numéro de téléphone sont déjà utilisés");
        } else if (existingEmail) {
            throw new Error("Cette adresse email est déjà utilisée");
        } else if (existingPhone) {
            throw new Error("Ce numéro de téléphone est déjà utilisé");
        }

        // Hasher le mot de passe
        const hash = await hashPassword(password);

        // Générer un token de vérification email
        const verificationToken = await generateVerificationToken();

        // ✅ Créer l'utilisateur (sans email/phone dans User)
        const user = await prisma.user.create({
            data: {
                password: hash,
                firstName,
                lastName,
                status: 'PENDING',
            },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                status: true,
                createdAt: true,
            }
        });

        // ✅ Créer les entrées Email et Phone
        await Promise.all([
            prisma.userEmail.create({
                data: {
                    email: email,
                    types: ['PRIMARY', 'CONTACT'],
                    userId: user.id,
                    verified: false,
                    isLoginAllowed: true,
                    // notifications: true,
                }
            }),
            prisma.userPhone.create({
                data: {
                    phone: phoneNumber,
                    types: ['PRIMARY', 'CONTACT'],
                    userId: user.id,
                    verified: false,
                }
            })
        ]);

        const expiry = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 heures

        // Stocker le token généré
        await prisma.verificationToken.create({
            data: {
                identifier: email,
                token: verificationToken,
                expires: expiry,
                type: 'EMAIL_VERIFICATION'
            }
        });

        // Envoyer email de vérification
        await emailService.sendVerification(user, email, verificationToken, expiry);

        // Logger l'activité
        await userActivityService.log(user.id, "SIGNUP", "Nouvelle inscription", req);

        return {
            success: true,
            user,
            email,
            phoneNumber
        }
    };

    async whoami(token, res) {
        const session = await prisma.session.findUnique({
            where: { token },
            include: {
                user: {
                    include: {
                        wallet: {
                            select: {
                                isActive: true,
                                balance: true
                            }
                        },
                        emails: true,
                        phones: true,
                        address: true,
                        sessions: true,
                        security: true,
                        pushSubscriptions: {
                            select: {
                                isActive: true
                            }
                        },
                    }
                },
            },
        });

        if (!session || session.expiresAt < new Date() || session.isRevoked) {
            res.clearCookie('adscity.sid', {
                domain: process.env.NODE_ENV === 'production' ? '.adscity.net' : 'localhost',
                path: '/',
            });
            return {
                success: false,
                authenticated: false,
            };
        }

        return {
            success: true,
            authenticated: true,
            session: session
        }
    };

    async signOut(token, userId, res) {
        if (token) {
            // 1. Marquer la session comme révoquée
            await prisma.session.updateMany({
                where: {
                    token,
                    userId // Sécurité : vérifier que l'user possède le token
                },
                data: {
                    isRevoked: true,
                    isCurrent: false,
                    expiresAt: new Date() // Expiration immédiate
                }
            });
        }

        // 2. Si on a l'userId, révoquer toutes les sessions (déconnexion globale)
        if (userId) {
            await prisma.session.updateMany({
                where: {
                    userId,
                    expiresAt: { gt: new Date() } // Seulement les sessions valides
                },
                data: {
                    isRevoked: true,
                    isCurrent: false,
                    expiresAt: new Date()
                }
            });

            // Log de déconnexion globale
            await userActivityService.log(userId, 'SIGNOUT_GLOBAL', 'Déconnexion de tous les appareils', req);
        } else if (token) {
            // Log de déconnexion simple
            await userActivityService.log('SYSTEM', 'SIGNOUT_SESSION', 'Session terminée', req);
        }

        // 3. Nettoyer les cookies sur tous les domaines
        const domains = getDomainsForEnvironment();

        domains.forEach(domain => {
            res.clearCookie('adscity.sid', {
                domain: domain,
                path: '/',
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax'
            });
        });

        return { success: true };
    };

    async forgotPassword(email, captchaToken, req) {
        // Validation CAPTCHA
        if (!captchaToken) throw new Error('CAPTCHA requis');
        const captchaVerified = await checkCaptcha(captchaToken);
        if (!captchaVerified.success) throw new Error('CAPTCHA invalide');

        // Trouver l'utilisateur
        const user = await prisma.email.findFirst({
            where: {
                email: email
            },
            include: {
                user: true,
            }
        });

        if (!user) {
            throw new Error("Si cet email existe, un lien de réinitialisation a été envoyé.");
        }

        // Générer token de réinitialisation du mot de passe
        const resetToken = generateVerificationToken();
        const resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 heure

        // Stocker en base de données
        await prisma.verificationToken.create({
            data: {
                userId: user.id,

                token: resetToken,
                type: 'PASSWORD_RESET',
                expiresAt: resetExpires
            }
        });

        await emailService.sendResetPasswordEmail(user, resetToken);

        // ✅ Logger l'activité via le service
        await userActivityService.log(user.id, "FORGOT_PASSWORD", "Mot de passe oublié", req);

        return { success: true }
    };

    async resetPassword(token, password, captchaToken, req) {
        // Validation CAPTCHA
        if (!captchaToken) throw new Error('CAPTCHA requis');
        const captchaVerified = await checkCaptcha(captchaToken);
        if (!captchaVerified.success) throw new Error('CAPTCHA invalide');

        // Vérifier le token
        const verificationToken = await prisma.verificationToken.findUnique({
            where: { token },
            include: { user: true }
        });

        if (!verificationToken || !verificationToken.user) {
            throw new Error("Token invalide ou expiré");
        }

        const user = verificationToken.user;

        // Hasher le mot de passe
        const hash = await hashPassword(password);

        // Mettre à jour le mot de passe
        await prisma.user.update({
            where: { id: user.id },
            data: { password: hash }
        });

        // Supprimer le token après utilisation (bonne pratique)
        await prisma.verificationToken.delete({ where: { token } });

        // ✅ Logger l'activité via le service
        await userActivityService.log(user.id, "PASSWORD_RESET", "Réinitialisation du mot de passe réussie", req);

        return { success: true };
    };

    async verifyEmailOTPCode(email, code) {
        const now = new Date();

        // Trouver l'utilisateur
        const existingEmail = await prisma.userEmail.findFirst({
            where: { email: email },
            include: { user: true }
        });

        if (!existingEmail) throw new Error('Aucun utilisateur trouvé avec cet email');
        if (!existingEmail.user.isActive) throw new Error('Ce compte a été désactivé');
        if (existingEmail.verified) throw new Error('Email déjà vérifié');

        // Vérifier le code
        const verificationCode = await prisma.otp.findFirst({
            where: {
                userId: existingEmail.user.id,
                code: parseInt(code),
                type: 'EMAIL_VERIFICATION',
                used: false,
                expiresAt: { gt: now }
            }
        });

        if (!verificationCode) {
            throw new Error('Code invalide ou expiré');
        }

        // Marquer comme utilisé
        await prisma.otp.update({
            where: { id: verificationCode.id },
            data: { used: true }
        });

        // Supprimer les autres codes
        await prisma.otp.deleteMany({
            where: {
                userId: existingEmail.user.id,
                type: 'EMAIL_VERIFICATION',
                used: false,
                id: { not: verificationCode.id }
            }
        });

        // Mettre à jour l'email
        await prisma.userEmail.update({
            where: { id: existingEmail.id },
            data: {
                verified: true,
                verifiedAt: new Date()
            }
        });

        // Récupérer données utilisateur
        const userWithDetails = await prisma.user.findUnique({
            where: { id: existingEmail.user.id },
            include: {
                emails: { where: { email: email } },
                phones: { where: { types: { has: 'PRIMARY' } } }
            }
        });


        const primaryPhone = userWithDetails.phones[0];

        const formatedUser = {
            id: userWithDetails.id,
            email: email,
            phone: primaryPhone?.phone,
            firstName: userWithDetails.firstName,
            lastName: userWithDetails.lastName,
            emailVerified: true,
            phoneVerified: primaryPhone?.verified || false,
        }

        return {
            success: true,
            user: formatedUser,
            nextStep: primaryPhone?.verified ? 'signin' : 'verify-phone'
        }
    };

    async verifyPhoneOTPCode(phone, code) {
        const now = new Date();

        const existingPhone = await prisma.phone.findFirst({
            where: { phone: phone },
            include: {
                user: {
                    include: {
                        phones: {
                            where: { types: { has: 'PRIMARY' } }
                        }
                    }
                }
            }
        });

        if (!existingPhone) throw new Error("Aucun trouvé");
        if (existingPhone.user.isActive) throw new Error("Ce compte a été désactivé");

        // ✅ Vérifier si le phone PRIMARY est déjà vérifié
        const primaryPhone = existingPhone.user.phones[0];
        if (primaryPhone?.verified) {
            throw new Error('Numéro de téléphone déjà vérifié');
        }

        const verificationCode = await prisma.otp.findFirst({
            where: {
                userId: existingPhone.user.id,
                code: parseInt(code),
                type: 'PHONE_VERIFICATION',
                used: false,
                expiresAt: { gt: now }
            }
        });

        if (!verificationCode) {
            throw new Error('Code invalide ou expiré');
        }

        await prisma.otp.update({
            where: { id: verificationCode.id },
            data: { used: true }
        });

        if (primaryPhone) {
            await prisma.phone.update({
                where: { id: primaryPhone.id },
                data: {
                    verified: true,
                    verifiedAt: new Date()
                }
            });
        }

        // ✅ Supprimer les autres codes phone
        await prisma.otp.deleteMany({
            where: {
                userId: existingPhone.user.id,
                type: 'PHONE_VERIFICATION',
                used: false,
                id: { not: verificationCode.id }
            }
        });

        return { success: true };
    };

    async sendPhoneOTPCode(email, phone, req) {
        const existingEmail = await prisma.userEmail.findFirst({
            where: { email: email },
            include: {
                user: {
                    include: {
                        phones: {
                            where: {
                                phone: phone,
                                types: { has: 'PRIMARY' }
                            }
                        }
                    }
                }
            }
        });

        if (!existingEmail) throw new Error('Utilisateur introuvable');
        if (!existingEmail.user.isActive) throw new Error('Ce compte a été désactivé');

        // ✅ Vérifier si le phone est déjà vérifié
        const primaryPhone = existingEmail.user.phones[0];
        if (primaryPhone?.verified) {
            throw new Error('Le numéro est déjà vérifié');
        }

        const expiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

        const codesSentToday = await prisma.otp.count({
            where: {
                userId: existingEmail.user.id,
                type: 'PHONE_VERIFICATION',
                createdAt: {
                    gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // 24h
                },
            },
        });

        if (codesSentToday >= 5) {
            throw new Error('Trop de tentatives. Réessayez demain.');
        }

        // Génère le code OTP
        const otpCode = await generateOtpCode();

        await prisma.otp.create({
            data: {
                code: otpCode,
                type: 'PHONE_VERIFICATION',
                userId: existingEmail.user.id,
                used: false,
                expiresAt: expiry,
            }
        });

        // 📲 TODO: remplacer par Twilio / SMS provider
        console.log(`📱 Code OTP envoyé à ${phone}: ${otpCode}`);

        await userActivityService.log(
            existingEmail.user.id,
            'OTP_SEND',
            'Envoi du code de vérification téléphonique',
            req
        );

        return { success: true };
    };

    async verifyEmailWithToken(token, email) {
        // Trouver le token de vérification
        const verificationToken = await prisma.verificationToken.findFirst({
            where: {
                token: token,
                identifier: email,
                type: 'EMAIL_VERIFICATION',
                expires: {
                    gt: new Date()
                }
            }
        });

        if (!verificationToken) {
            throw new Error('Token invalide ou expiré');
        }

        // Marquer l'email comme vérifié
        const updatedEmail = await prisma.email.update({
            where: {
                email: email
            },
            data: {
                verified: true,
                verifiedAt: new Date()
            }
        });

        // Supprimer le token utilisé
        await prisma.verificationToken.delete({
            where: {
                id: verificationToken.id
            }
        });

        return {
            success: true,
            email: updatedEmail.email,
            verified: updatedEmail.verified,
        }
    };

    async sendRecoveryCode(phone, req) {
        const userPhone = await prisma.userPhone.findFirst({
            where: { phone },
            include: {
                user: {
                    include: {
                        phones: {
                            where: {
                                phone,
                                types: { has: 'PRIMARY' }
                            }
                        }
                    }
                }
            }
        });

        if (!userPhone) throw new Error('Ce numéro n\'est pas associé à un compte');
        if (!userPhone.user.isActive) throw new Error('Ce compte a été désactivé');

        // Vérifier que le téléphone est bien vérifié
        const primaryPhone = userPhone.user.phones[0];
        if (!primaryPhone?.verified) {
            throw new Error('Ce numéro n\'est pas vérifié. Veuillez d\'abord vérifier votre téléphone.');
        }

        // Optionnel : invalider les anciens OTP de récupération non utilisés
        await prisma.otp.updateMany({
            where: {
                userId: userPhone.user.id,
                type: 'EMAIL_RECOVERY',
                used: false,
                expiresAt: { gt: new Date() }
            },
            data: { expiresAt: new Date() } // ou les supprimer
        });

        const expiry = new Date(Date.now() + 15 * 60 * 60 * 1000); // 15 mins
        const otpCode = await generateOtpCode();

        await prisma.otp.create({
            data: {
                code: otpCode,
                type: 'EMAIL_RECOVERY', // Nouveau type
                userId: userPhone.user.id,
                expiresAt: expiry,
            }
        });

        console.log(`📱 Code de récupération envoyé à ${phone}: ${otpCode}`);

        await userActivityService.log(
            userPhone.user.id,
            'RECOVERY_CODE_SENT',
            'Envoi du code de récupération par téléphone',
            req
        );

        return { success: true };
    }

    async verifyRecoveryCode(phone, code) {
        const userPhone = await prisma.userPhone.findFirst({
            where: { phone },
            include: {
                user: {
                    include: {
                        emails: {
                            where: { types: { has: 'PRIMARY' } } // Email principal
                        }
                    }
                }
            }
        });

        if (!userPhone) throw new Error('Numéro non trouvé');

        const otp = await prisma.otp.findFirst({
            where: {
                code: parseInt(code), // selon le type de `code` (Int)
                userId: userPhone.user.id,
                type: 'EMAIL_RECOVERY',
                used: false,
                expiresAt: { gt: new Date() }
            }
        });

        if (!otp) {
            throw new Error('Code invalide ou expiré');
        }

        // Gestion des tentatives
        if (otp.attempts >= otp.maxAttempts) {
            throw new Error('Trop de tentatives. Demandez un nouveau code.');
        }

        // Incrémenter les tentatives
        await prisma.otp.update({
            where: { id: otp.id },
            data: { attempts: { increment: 1 } }
        });

        // Vérifier le code (si nécessaire, déjà fait par la requête)
        // Marquer comme utilisé
        await prisma.otp.update({
            where: { id: otp.id },
            data: { used: true, usedAt: new Date() }
        });

        // Récupérer l'email principal
        const primaryEmail = userPhone.user.emails[0]?.email;
        if (!primaryEmail) {
            throw new Error('Aucun email principal trouvé pour ce compte');
        }

        return { success: true, email: primaryEmail };
    }

    async verifyEmail(token, email, req) {
        // 1. Chercher le token dans la table VerificationToken
        const verificationToken = await prisma.verificationToken.findFirst({
            where: {
                token: token,
                identifier: email,
                type: 'EMAIL_VERIFICATION',
                expires: {
                    gt: new Date() // pas expiré
                }
            }
        });

        if (!verificationToken) {
            return { success: false, message: 'Lien de vérification invalide ou expiré' };
        }

        // 2. Trouver l'email de l'utilisateur
        const userEmail = await prisma.userEmail.findUnique({
            where: { email: email },
            include: { user: true }
        });

        if (!userEmail) {
            return { success: false, message: 'Email non trouvé' };
        }

        // 3. Marquer l'email comme vérifié
        await prisma.userEmail.update({
            where: { id: userEmail.id },
            data: { verified: true }
        });

        // Optionnel : mettre à jour le statut de l'utilisateur si tous les emails sont vérifiés ? (à voir)

        // 4. Supprimer le token (ou le marquer comme utilisé)
        await prisma.verificationToken.delete({
            where: { id: verificationToken.id }
        });

        // 5. Logger l'activité
        await userActivityService.log(userEmail.userId, 'EMAIL_VERIFIED', 'Email vérifié avec succès', req);

        return { success: true };
    }
};

module.exports = new AuthService();