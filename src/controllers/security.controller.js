const { prisma } = require("../config/database");
const EmailService = require("../services/email.service");
const ActivityService = require("../services/user-activity.service");
const { AppError } = require("../utils/app-error");
const { catchAsync } = require("../utils/catch-async");
const { comparePassword, generateOtpCode } = require("../utils/jwt");

exports.verifyPassword = catchAsync(async (req, res, next) => {
    const { password } = req.body;
    const userId = req.user.id;

    if (!password) {
        return next(new AppError('Mot de passe requis', 400));
    }

    // Récupérer l'utilisateur avec le mot de passe
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, password: true }
    });

    if (!user) {
        return next(new AppError('Utilisateur non trouvé', 400));
    }

    // Vérifier le mot de passe
    const isValid = await comparePassword(password, user.password);

    if (!isValid) {
        return next(new AppError('Mot de passe incorrect', 401));
    }

    // Enregistrer la vérification réussie
    ActivityService.log(user.id, 'PASSWORD_VERIFICATION', "Mot de passe vérifié", req);

    res.json({
        success: true,
        message: 'Mot de passe vérifié avec succès'
    });
});

exports.verifyOtp = catchAsync(async (req, res, next) => {
    const { code, type = 'EMAIL_VERIFICATION' } = req.body;
    const userId = req.user.id;

    if (!code || code.length !== 4) {
        return next(new AppError('Code OTP invalide', 400));
    }

    // Récupérer l'utilisateur
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true }
    });

    if (!user) {
        return next(new AppError('Utilisateur non trouvé', 400));
    }

    // Rechercher un OTP valide et non expiré
    const otpRecord = await prisma.otp.findFirst({
        where: {
            userId,
            code,
            type,
            used: false,
            expiresAt: {
                gt: new Date()
            }
        }
    });

    if (!otpRecord) {
        // Enregistrer l'échec de vérification
        await ActivityService.log(user.id, 'OTP_VERIFICATION', "Vérification échoué", req);

        return next(new AppError('Code OTP invalide ou expiré', 401));
    }

    // Marquer l'OTP comme utilisé
    await prisma.otp.update({
        where: { id: otpRecord.id },
        data: { used: true, usedAt: new Date() }
    });

    // Enregistrer la vérification réussie
    ActivityService.log(user.id, 'OTP_VERIFICATION', "Vérification réussie", req);

    res.json({
        success: true,
        message: 'Code OTP vérifié avec succès'
    });
});

exports.sendOtpToEmail = catchAsync(async (req, res, next) => {
    const userId = req.user.id;


    // Récupérer l'utilisateur
    const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
            emails: {
                where: {
                    types: { has: 'PRIMARY' },
                    verified: true
                }
            }
        }
    });

    if (!user || user.emails.length === 0) {
        return next(new AppError('Aucun email vérifié trouvé', 400));
    }

    const userEmail = user.emails[0].email;

    const userToSendEmail = {
        firstName: user.firstName,
        lastName: user.lastName,
        email: userEmail
    }

    // Générer et sauvegarder l'OTP
    const otpCode = await generateOtpCode();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    await prisma.otp.create({
        data: {
            userId,
            code: otpCode,
            type: 'EMAIL_VERIFICATION',
            expiresAt,
            used: false
        }
    });

    // Envoyer l'email
    await EmailService.sendOtpToEmail(userToSendEmail, otpCode);

    res.json({
        success: true,
        message: 'Code de vérification envoyé par email'
    });
});

exports.sendOtpToPhone = catchAsync(async (req, res, next) => {
    const userId = req.user.id;


    // Récupérer l'utilisateur
    const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
            phones: {
                where: {
                    types: { has: 'PRIMARY' },
                    verified: true
                }
            }
        }
    });

    if (!user || user.phones.length === 0) {
        return next(new AppError('Aucun numéro de téléphone vérifié trouvé', 400));
    }

    const userPhone = user.phones[0].phone;

    const userToSendEmail = {
        firstName: user.firstName,
        lastName: user.lastName,
        phone: userPhone
    }

    // Générer et sauvegarder l'OTP
    const otpCode = await generateOtpCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await prisma.otp.create({
        data: {
            userId,
            code: otpCode,
            type: 'SMS_VERIFICATION',
            expiresAt,
            used: false
        }
    });

    // Envoyer l'email SMS
    await EmailService.sendOtpToEmail(userToSendEmail, otpCode);

    res.json({
        success: true,
        message: 'Code de vérification envoyé par sms'
    });
});

/**
 * Audit complet de la sécurité du compte utilisateur
 */
exports.getSecurityCheckup = catchAsync(async (req, res, next) => {
    const userId = req.user.id;

    
})