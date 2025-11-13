const { v4: uuidv4 } = require('uuid');
const { validationResult } = require("express-validator");
const { catchAsync } = require("../../../utils/catch-async");
const { prisma } = require('../../../config/database');
const {
    comparePassword,
    hashPassword,
    generateVerificationCode,
    generateOtpCode
} = require('../../../utils/jwt');
const { checkCaptcha, getServiceFromHost } = require('../../../middlewares/auth');
const ActivityService = require('../../../services/user-activity.service');
const { AppError } = require('../../../utils/app-error');
const SessionService = require('../../../services/session.service');
const EmailService = require('../../../services/email.service');
const DeviceTrustService = require('../../../services/device-trust.service');

exports.signinWithEmailOrPhone = catchAsync(async (req, res, next) => {
    const { emailOrPhone, password, rememberMe, captchaToken } = req.body;

    // Validation CAPTCHA
    if (!captchaToken) return next(new AppError('CAPTCHA requis', 400));
    const captchaVerified = await checkCaptcha(captchaToken);
    if (!captchaVerified.success) return next(new AppError('CAPTCHA invalide', 400));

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
                where: { email: emailOrPhone }
            },
            phones: {
                where: { phone: emailOrPhone }
            }
        }
    });
    if (!user) return next(new AppError('Identifiants invalides', 401));

    // Vérification mot de passe
    const isValidPassword = await comparePassword(password, user.password);
    if (!isValidPassword) return next(new AppError('Identifiants invalides', 401));

    // Reset sécurité + mise à jour
    await prisma.user.update({
        where: { id: user.id },
        data: {
            loginAttempts: 0,
            lockUntil: null,
            lastLogin: new Date(),
            loginCount: { increment: 1 }
        },
    });

    const token = uuidv4();
    const expiryDays = rememberMe ? 30 : 7;
    const expiry = new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000);

    // 🛡️ Création de session avec analyse avancée
    const session = await SessionService.createSession(user.id, req, rememberMe, token, expiry);

    // 🛡️ Analyse de confiance du device
    const deviceTrust = await DeviceTrustService.analyzeDeviceTrust(user.id, session);

    // 🛡️ Détection d'activités suspectes
    const securityAlerts = await SessionService.detectSuspiciousActivity(user.id, session);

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
    await ActivityService.log(
        user.id,
        'SIGNIN',
        `Connexion réussie${securityAlerts.length > 0 ? ' - Alertes de sécurité détectées' : ''}`,
        req,
        { securityAlerts }
    );

    // 🛡️ Notifier l'utilisateur si activités suspectes
    if (securityAlerts.length > 0) {
        // Envoyer une notification email/push
        await EmailService.sendSecurityAlert(user, securityAlerts);
    }

    // Combiner les alertes
    const allSecurityAlerts = [
        ...securityAlerts,
        ...(deviceTrust.trustScore < 40 ? [{
            type: 'LOW_DEVICE_TRUST',
            severity: 'MEDIUM',
            message: `Nouvel appareil détecté (confiance: ${deviceTrust.confidence})`
        }] : [])
    ];

    res.status(200).json({
        success: true,
        message: 'Connexion réussie',
        user: {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phone: user.phone,
            role: user.role,
            emailVerified: user.emailVerified,
            phoneVerified: user.phoneVerified,
            lastLogin: user.lastLogin,
        },
        security: {
            alerts: allSecurityAlerts,
            deviceTrust: deviceTrust,
            newDevice: deviceTrust.isNewDevice
        }
    });
});

exports.createUser = catchAsync(async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return next(new AppError('Données invalides', 400, errors.array()));
    }

    const { email, password, phoneNumber, firstName, lastName, captchaToken } = req.body;

    // Vérification CAPTCHA
    if (!captchaToken) {
        return next(new AppError('CAPTCHA requis', 400));
    }

    const captchaVerification = await checkCaptcha(captchaToken);
    if (!captchaVerification.success) {
        return next(new AppError('CAPTCHA invalide', 400));
    }

    // ✅ Vérification des doublons dans Email et Phone uniquement
    const [existingEmail, existingPhone] = await Promise.all([
        prisma.email.findUnique({
            where: { email: email }
        }),
        prisma.phone.findUnique({
            where: { phone: phoneNumber }
        })
    ]);

    if (existingEmail && existingPhone) {
        return next(new AppError("Cette adresse email et ce numéro de téléphone sont déjà utilisés", 409));
    } else if (existingEmail) {
        return next(new AppError("Cette adresse email est déjà utilisée", 409));
    } else if (existingPhone) {
        return next(new AppError("Ce numéro de téléphone est déjà utilisé", 409));
    }

    // Hasher le mot de passe
    const hash = await hashPassword(password);

    // Générer un code de vérification email
    const otpCode = await generateOtpCode();

    // ✅ Créer l'utilisateur (sans email/phone dans User)
    const user = await prisma.user.create({
        data: {
            password: hash,
            firstName,
            lastName,
        },
        select: {
            id: true,
            firstName: true,
            lastName: true,
            createdAt: true,
        }
    });

    // ✅ Créer les entrées Email et Phone
    await Promise.all([
        prisma.email.create({
            data: {
                email: email,
                types: ['PRIMARY', 'CONTACT'],
                userId: user.id,
                verified: false,
                isLoginAllowed: true,
                // notifications: true,
            }
        }),
        prisma.phone.create({
            data: {
                phone: phoneNumber,
                types: ['PRIMARY', 'CONTACT'],
                userId: user.id,
                verified: false,
            }
        })
    ]);

    const expiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 heures

    // Stocker le code généré
    await prisma.otp.create({
        data: {
            code: otpCode,
            type: 'EMAIL_VERIFICATION',
            userId: user.id,
            // email: email,
            // attempts: 1,
            expiresAt: expiry
        }
    });

    // Envoyer email de vérification
    await EmailService.sendVerification({
        ...user,
        email: email
    }, otpCode, expiry);

    // Logger l'activité
    await ActivityService.log(user.id, "SIGNUP", "Nouvelle inscription", req);

    res.status(201).json({
        success: true,
        status: 'success',
        message: 'Inscription réussie. Veuillez vérifier votre email.',
        user: {
            ...user,
            email: email, // Inclure l'email dans la réponse
            phone: phoneNumber // Inclure le phone dans la réponse
        }
    });
});

exports.whoami = catchAsync(async (req, res) => {
    const token = req.cookies['adscity.sid'];

    if (!token) {
        return res.status(200).json({
            authenticated: false,
            service: getServiceFromHost(req.headers.host)
        });
    }

    const session = await prisma.session.findUnique({
        where: { token },
        include: {
            user: {
                include: {
                    wallet: true,
                    emails: true,
                    phones: true,
                    address: true,
                    sessions: true,
                }
            }
        },
    });

    if (!session || session.expiresAt < new Date() || session.isRevoked) {
        res.clearCookie('adscity.sid', {
            domain: process.env.NODE_ENV === 'production' ? '.adscity.net' : 'localhost',
            path: '/',
        });
        return res.status(200).json({
            success: false,
            authenticated: false,
            service: getServiceFromHost(req.headers.host)
        });
    }

    res.json({
        success: true,
        authenticated: true,
        service: getServiceFromHost(req.headers.host),
        user: session.user,
        session: {
            expiresAt: session.expiresAt,
            lastActivity: session.lastActivity
        }
    });
});

exports.refreshToken = catchAsync(async (req, res, next) => {
    const { refreshToken } = req.cookies;

    if (!refreshToken) {
        return next(new AppError('Token de rafraîchissement manquant', 401));
    }

    const decoded = verifyRefreshToken(refreshToken);

    if (!decoded) {
        return next(new AppError('Token de rafraîchissement invalide', 401));
    }

    const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, isActive: true }
    });

    if (!user || !user.isActive) {
        return next(new AppError('Utilisateur non trouvé', 404));
    }

    const { accessToken, refreshToken: newRefreshToken } = createTokens(user.id);

    res.cookie('refreshToken', newRefreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.json({
        status: 'success',
        data: { accessToken }
    });
});

exports.signOut = catchAsync(async (req, res) => {
    const token = req.cookies['adscity.sid'];
    const userId = req.user?.id;

    if (token) {
        // 1. Marquer la session comme révoquée
        await prisma.session.updateMany({
            where: {
                token: token,
                userId: userId // Sécurité : vérifier que l'user possède le token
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
                userId: userId,
                expiresAt: { gt: new Date() } // Seulement les sessions valides
            },
            data: {
                isRevoked: true,
                isCurrent: false,
                expiresAt: new Date()
            }
        });

        // Log de déconnexion globale
        await ActivityService.log(userId, 'SIGNOUT_GLOBAL', 'Déconnexion de tous les appareils', req);
    } else if (token) {
        // Log de déconnexion simple
        await ActivityService.log('SYSTEM', 'SIGNOUT_SESSION', 'Session terminée', req);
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

    res.status(200).json({
        success: true,
        message: userId ? 'Déconnexion réussie de tous les appareils' : 'Déconnexion réussie'
    });
});

exports.forgotPassword = catchAsync(async (req, res, next) => {
    const { email, captchaToken } = req.body;

    // Vérification CAPTCHA
    if (!captchaToken) {
        return next(new AppError('Vérification CAPTCHA requise', 400));
    }

    const captchaVerification = await checkCaptcha(captchaToken);
    if (!captchaVerification.success) {
        return next(new AppError('CAPTCHA invalide', 400));
    }

    // Trouver l'utilisateur
    const user = await prisma.user.findUnique({
        where: { email }
    });

    if (!user) {
        return res.json({
            success: true,
            status: 'success',
            message: 'Si cet email existe, un lien de réinitialisation a été envoyé.'
        });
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

    await sendResetPasswordEmail(user, resetToken);

    res.json({
        success: true,
        status: 'success',
        message: 'Si cet email existe, un lien de réinitialisation a été envoyé.'
    });
});

exports.resetPassword = catchAsync(async (req, res, next) => {
    const { token, password, captchaToken } = req.body;

    // Vérification CAPTCHA
    if (!captchaToken) {
        return next(new AppError('Vérification CAPTCHA requise', 400));
    }

    const captchaVerification = await checkCaptcha(captchaToken);
    if (!captchaVerification.success) {
        return next(new AppError('CAPTCHA invalide', 400));
    }

    // Vérifier le token
    const verificationToken = await prisma.verificationToken.findUnique({
        where: { token },
        include: { user: true }
    });

    if (!verificationToken || !verificationToken.user) {
        return next(new AppError("Token invalide ou expiré", 400));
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
    await ActivityService.log(user.id, "PASSWORD_RESET", "Réinitialisation du mot de passe réussie", req);

    res.json({
        status: "success",
        message: "Mot de passe réinitialisé avec succès"
    });
});

exports.verifyEmailOTPCode = catchAsync(async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return next(new AppError('Données invalides', 400, errors.array()));
    }

    const { email, code } = req.body;

    console.log('📧 Vérification OTP:', { email, code });
    const now = new Date();

    // Trouver l'utilisateur
    const existingEmail = await prisma.email.findFirst({
        where: { email: email },
        include: { user: true }
    });

    if (!existingEmail) return next(new AppError('Aucun utilisateur trouvé avec cet email', 404));
    if (!existingEmail.user.isActive) return next(new AppError('Ce compte a été désactivé', 401));
    if (existingEmail.verified) return next(new AppError('Email déjà vérifié', 400));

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
        return next(new AppError('Code invalide ou expiré', 400));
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
    await prisma.email.update({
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

    res.status(200).json({
        success: true,
        message: 'Email vérifié avec succès',
        user: {
            id: userWithDetails.id,
            email: email,
            phone: primaryPhone?.phone,
            firstName: userWithDetails.firstName,
            lastName: userWithDetails.lastName,
            emailVerified: true,
            phoneVerified: primaryPhone?.verified || false
        },
        nextStep: primaryPhone?.verified ? 'signin' : 'verify-phone'
    });
});

exports.verifyPhoneOTPCode = catchAsync(async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return next(new AppError('Données invalides', 400, errors.array()));
    }

    const { email, code } = req.body;
    const now = new Date();

    // ✅ CORRECTION: Recherche via Email table
    const existingEmail = await prisma.email.findFirst({
        where: { email: email },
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

    if (!existingEmail) return next(new AppError('Aucun utilisateur trouvé avec cet email', 404));
    if (!existingEmail.user.isActive) return next(new AppError('Ce compte a été désactivé', 401));

    // ✅ Vérifier si le phone PRIMARY est déjà vérifié
    const primaryPhone = existingEmail.user.phones[0];
    if (primaryPhone?.verified) {
        return next(new AppError('Numéro de téléphone déjà vérifié', 400));
    }

    // ✅ CORRECTION: Utiliser le même modèle Otp
    const verificationCode = await prisma.otp.findFirst({
        where: {
            userId: existingEmail.user.id,
            code: parseInt(code),
            type: 'PHONE_VERIFICATION',
            used: false,
            expiresAt: { gt: now }
        }
    });

    if (!verificationCode) {
        return next(new AppError('Code invalide ou expiré', 400));
    }

    // ✅ CORRECTION: Utiliser 'used' (pas 'isUsed')
    await prisma.otp.update({
        where: { id: verificationCode.id },
        data: { used: true }
    });

    // ✅ CORRECTION: Mettre à jour le phone (pas User)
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
            userId: existingEmail.user.id,
            type: 'PHONE_VERIFICATION',
            used: false,
            id: { not: verificationCode.id }
        }
    });

    res.status(200).json({
        success: true,
        message: 'Numéro de téléphone vérifié avec succès',
        nextStep: 'signin'
    });
});

exports.sendPhoneOTPCode = catchAsync(async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return next(new AppError('Données invalides', 400, errors.array()));
    }

    const { email, phone } = req.body;

    console.log("📱 Envoi OTP Phone:", { email, phone });

    if (!email || !phone) {
        return next(new AppError('Email et numéro de téléphone requis', 400));
    }

    // ✅ Recherche via Email table
    const existingEmail = await prisma.email.findFirst({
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

    if (!existingEmail) return next(new AppError('Utilisateur introuvable', 404));
    if (!existingEmail.user.isActive) return next(new AppError('Ce compte a été désactivé', 403));

    // ✅ Vérifier si le phone est déjà vérifié
    const primaryPhone = existingEmail.user.phones[0];
    if (primaryPhone?.verified) {
        return next(new AppError('Le numéro est déjà vérifié', 400));
    }

    const expiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 heures

    // ✅ CORRECTION: Compter dans Otp table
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
        return next(new AppError('Trop de tentatives. Réessayez demain.', 429));
    }

    // Génère le code OTP
    const otpCode = await generateOtpCode();

    // ✅ CORRECTION: Créer avec tous les champs requis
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

    await ActivityService.log(
        existingEmail.user.id,
        'OTP_SEND',
        'Envoi du code de vérification téléphonique',
        req
    );

    res.status(200).json({
        success: true,
        status: 'success',
        message: 'Code de vérification envoyé avec succès',
    });
});

exports.verifyEmailWithToken = catchAsync(async (req, res, next) => {
    const { token, email } = req.body;

    if (!token || !email) {
        return next(new AppError('Token et email sont requis', 400));
    }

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
        return next(new AppError('Token invalide ou expiré', 400));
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

    res.status(200).json({
        success: true,
        message: 'Email vérifié avec succès',
        data: {
            email: updatedEmail.email,
            verified: updatedEmail.verified
        }
    });
})