const { catchAsync } = require("../../../utils/catch-async");
const ActivityService = require('../../../services/user-activity.service');
const { AppError } = require('../../../utils/app-error');
const { prisma } = require("../../../config/database");
const { comparePassword, generateOtpCode } = require("../../../utils/jwt");
const EmailService = require("../../../services/email.service");

exports.verifyPassword = catchAsync(async (req, res, next) => {
    const { password } = req.body;
    const userId = req.user.id;

    // Validation
    if (!password) {
        return next(new AppError('Le mot de passe est requis', 400));
    }

    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { password: true }
    });

    if (!user) {
        throw new AppError('Utilisateur non trouvé', 404);
    }

    const isValidPassword = await comparePassword(password, user.password);
    if (!isValidPassword) return next(new AppError('Identifiants invalides', 401));

    res.status(200).json({
        success: true,
        message: "Mot de passe correct"
    })
});

exports.verifyOtp = catchAsync(async (req, res, next) => {
    const { code, type = 'EMAIL_VERIFICATION' } = req.body;
    const userId = req.user.id;

    // Validation
    if (!code || code.length !== 4) {
        return next(new AppError('Code OTP invalide', 400));
    }

    // Types de vérification autorisés
    const allowedTypes = ['EMAIL_VERIFICATION', 'SMS_VERIFICATION', 'PHONE_VERIFICATION', 'SECURITY_VERIFICATION'];
    if (!allowedTypes.includes(type)) {
        return next(new AppError('Type de vérification invalide', 400));
    }

    // Rechercher l'OTP valide
    const otpRecord = await prisma.otp.findFirst({
        where: {
            userId: userId,
            code: parseInt(code),
            type: type,
            expiresAt: {
                gt: new Date() // Vérifier que l'OTP n'a pas expiré
            },
            used: false // S'assurer qu'il n'a pas déjà été utilisé
        }
    });

    if (!otpRecord) {
        return next(new AppError('Code de vérification invalide ou expiré', 400));
    }

    // Marquer l'OTP comme utilisé
    await prisma.otp.update({
        where: { id: otpRecord.id },
        data: { used: true, usedAt: new Date() }
    });

    res.status(200).json({
        success: true,
        message: "Code de vérification validé avec succès",
        data: {
            type: type,
            verifiedAt: new Date()
        }
    });
});

exports.sendOtpToEmail = catchAsync(async (req, res, next) => {
    const userId = req.user.id;

    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            firstName: true,
            lastName: true,
            emails: {
                where: {
                    types: { has: 'PRIMARY' }
                }
            }
        }
    })

    if (!user) {
        return next(new AppError("Aucun email associé à cet utilisateur", 400));
    }

    const userEmail = user.emails[0].email;
    const otpCode = await generateOtpCode();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes dans le futur

    await prisma.otp.create({
        data: {
            userId: userId,
            code: otpCode,
            expiresAt: expiresAt,
            type: 'EMAIL_VERIFICATION'
        }
    });

    const userData = {
        email: userEmail,
        firstName: user.firstName,
        lastName: user.lastName
    }

    await EmailService.sendOtpToEmail(userData, otpCode);

    res.json({
        success: true,
        message: "Otp Code de vérification envoyé par email"
    })
});

exports.sendOtpToPhone = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const userPhone = req.user.phone;

    if (!userPhone) {
        return next(new AppError('Aucun numéro de téléphone associé à ce compte', 400));
    }

    const code = await generateOtpCode();

    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 mins

    // Supprimer les anciens OTP

});

exports.getSecurityCheckup = catchAsync(async (req, res, next) => {
    const userId = req.user.id;

    // Récupérer toutes les données en parallèle
    const [
        user,
        sessions,
        recentActivity,
        emails,
        phones
    ] = await Promise.all([
        prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                lastLogin: true,
                loginCount: true,
                createdAt: true
            }
        }),
        prisma.session.findMany({
            where: {
                userId: userId,
                expiresAt: { gt: new Date() },
                isRevoked: false
            },
            orderBy: { createdAt: 'desc' }
        }),
        prisma.activityLog.findMany({
            where: {
                userId: userId,
                action: {
                    in: ['SIGNIN', 'SIGNUP', 'PASSWORD_CHANGE', 'EMAIL_VERIFIED', 'PHONE_VERIFIED']
                },
                createdAt: {
                    gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // 30 jours
                }
            },
            orderBy: { createdAt: 'desc' },
            take: 10
        }),
        prisma.email.findMany({
            where: { userId: userId },
            select: {
                email: true,
                types: true,
                verified: true,
                verifiedAt: true,
                isLoginAllowed: true
            }
        }),
        prisma.phone.findMany({
            where: { userId: userId },
            select: {
                phone: true,
                types: true,
                verified: true,
                verifiedAt: true
            }
        })
    ]);

    // Analyser la sécurité
    const securityAnalysis = analyzeSecurity({
        user,
        sessions,
        recentActivity,
        emails,
        phones
    });

    res.status(200).json({
        success: true,
        data: securityAnalysis
    });
});

// Fonction d'analyse de sécurité
function analyzeSecurity(data) {
    const { user, sessions, recentActivity, emails, phones } = data;

    let recommendedActions = 0;
    const sections = {
        loginRecovery: { title: 'Connexion et récupération', items: [], status: 'complete' },
        devices: { title: 'Vos appareils', items: [], status: 'complete' },
        activity: { title: 'Activité récente', items: [], status: 'complete' },
        recovery: { title: 'Méthodes de récupération', items: [], status: 'complete' }
    };

    // === CONNEXION ET RÉCUPÉRATION ===
    const primaryEmail = emails.find(e => e.types.includes('PRIMARY'));
    const has2FA = false; // À implémenter selon votre système 2FA
    const recoveryEmail = emails.find(e => e.types.includes('RECOVERY'));
    const recoveryPhone = phones.find(p => p.types.includes('RECOVERY'));

    // Validation 2 étapes
    sections.loginRecovery.items.push({
        id: '2fa',
        label: 'Validation en deux étapes',
        status: has2FA ? 'enabled' : 'missing',
        description: has2FA ? 'Activée' : 'Ajoutez une couche de sécurité supplémentaire'
    });
    if (!has2FA) recommendedActions++;

    // Email de récupération
    sections.loginRecovery.items.push({
        id: 'recovery_email',
        label: 'Email de récupération',
        status: recoveryEmail ? 'enabled' : 'missing',
        description: recoveryEmail ? recoveryEmail.email : 'Ajoutez un email de secours'
    });
    if (!recoveryEmail) recommendedActions++;

    // Téléphone de récupération
    sections.loginRecovery.items.push({
        id: 'recovery_phone',
        label: 'Téléphone de récupération',
        status: recoveryPhone ? 'enabled' : 'missing',
        description: recoveryPhone ? recoveryPhone.phone : 'Ajoutez un numéro de secours'
    });
    if (!recoveryPhone) recommendedActions++;

    // Mettre à jour le statut de la section
    sections.loginRecovery.status = sections.loginRecovery.items.some(item =>
        item.status === 'missing'
    ) ? 'needs_attention' : 'complete';

    // === APPAREILS ===
    const activeSessions = sessions.filter(s => !s.isRevoked);
    const uniqueDevices = [...new Set(activeSessions.map(s => s.deviceType))];

    sections.devices.items.push({
        id: 'current_devices',
        label: 'Appareils connectés',
        status: 'active',
        description: `${activeSessions.length} appareil(s) actif(s) - ${uniqueDevices.length} type(s)`
    });

    // Vérifier les appareils suspects
    if (uniqueDevices.length > 3) {
        sections.devices.items.push({
            id: 'multiple_devices',
            label: 'Appareils multiples',
            status: 'review',
            description: `Connexions depuis ${uniqueDevices.length} types d'appareils différents`
        });
        recommendedActions++;
        sections.devices.status = 'needs_attention';
    }

    // === ACTIVITÉ RÉCENTE ===
    const lastActivity = recentActivity[0];
    const daysSinceLastActivity = lastActivity ?
        Math.floor((new Date() - new Date(lastActivity.createdAt)) / (1000 * 60 * 60 * 24)) :
        null;

    sections.activity.items.push({
        id: 'recent_activity',
        label: 'Dernière activité',
        status: daysSinceLastActivity === null ? 'inactive' :
            daysSinceLastActivity > 30 ? 'review' : 'active',
        description: daysSinceLastActivity === null ? 'Aucune activité récente' :
            daysSinceLastActivity > 30 ? `Aucune activité depuis ${daysSinceLastActivity} jours` :
                `Activité il y a ${daysSinceLastActivity} jour(s)`
    });

    if (daysSinceLastActivity > 30) {
        recommendedActions++;
        sections.activity.status = 'needs_attention';
    }

    // === MÉTHODES DE RÉCUPÉRATION ===
    const verifiedEmails = emails.filter(e => e.verified).length;
    const verifiedPhones = phones.filter(p => p.verified).length;

    sections.recovery.items.push({
        id: 'verified_emails',
        label: 'Emails vérifiés',
        status: verifiedEmails > 0 ? 'enabled' : 'missing',
        description: `${verifiedEmails} email(s) vérifié(s)`
    });

    sections.recovery.items.push({
        id: 'verified_phones',
        label: 'Téléphones vérifiés',
        status: verifiedPhones > 0 ? 'enabled' : 'missing',
        description: `${verifiedPhones} numéro(s) vérifié(s)`
    });

    if (verifiedEmails === 0 || verifiedPhones === 0) {
        recommendedActions++;
        sections.recovery.status = 'needs_attention';
    }

    // Calcul du score de sécurité (0-100)
    const securityScore = calculateSecurityScore({
        has2FA,
        recoveryEmail: !!recoveryEmail,
        recoveryPhone: !!recoveryPhone,
        verifiedEmails,
        verifiedPhones,
        uniqueDevices: uniqueDevices.length,
        daysSinceLastActivity
    });

    return {
        status: recommendedActions > 0 ? 'needs_attention' : 'secure',
        score: securityScore,
        recommendedActions,
        lastActivity: daysSinceLastActivity !== null ? `${daysSinceLastActivity} jours` : 'Jamais',
        sections,
        stats: {
            totalSessions: activeSessions.length,
            uniqueDevices: uniqueDevices.length,
            verifiedEmails,
            verifiedPhones,
            recentActivities: recentActivity.length
        }
    };
}

function calculateSecurityScore(factors) {
    let score = 100;

    // Pénalités
    if (!factors.has2FA) score -= 30;
    if (!factors.recoveryEmail) score -= 15;
    if (!factors.recoveryPhone) score -= 15;
    if (factors.verifiedEmails === 0) score -= 10;
    if (factors.verifiedPhones === 0) score -= 10;
    if (factors.uniqueDevices > 3) score -= 10;
    if (factors.daysSinceLastActivity > 30) score -= 5;

    return Math.max(0, Math.min(100, score));
}

