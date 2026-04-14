const { prisma } = require("../../../config/database");
const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const { generateOtpCode, comparePassword } = require("../../../utils/jwt");
const emailService = require("../services/email.service");
const securityService = require("../services/security.service");
const userActivityService = require("../services/user.service");

class SecurityController {
    verifyPassword = catchAsync(async (req, res, next) => {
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
        userActivityService.log(user.id, 'PASSWORD_VERIFICATION', "Mot de passe vérifié", req);

        res.json({
            success: true,
            message: 'Mot de passe vérifié avec succès'
        });
    });

    verifyOtp = catchAsync(async (req, res, next) => {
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
            await userActivityService.log(user.id, 'OTP_VERIFICATION', "Vérification échoué", req);

            return next(new AppError('Code OTP invalide ou expiré', 401));
        }

        // Marquer l'OTP comme utilisé
        await prisma.otp.update({
            where: { id: otpRecord.id },
            data: { used: true, usedAt: new Date() }
        });

        // Enregistrer la vérification réussie
        userActivityService.log(user.id, 'OTP_VERIFICATION', "Vérification réussie", req);

        res.json({
            success: true,
            message: 'Code OTP vérifié avec succès'
        });
    });

    sendOtpToEmail = catchAsync(async (req, res, next) => {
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
        await emailService.sendOtpToEmail(userToSendEmail, otpCode);

        res.json({
            success: true,
            message: 'Code de vérification envoyé par email'
        });
    });

    sendOtpToPhone = catchAsync(async (req, res, next) => {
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
        await emailService.sendOtpToEmail(userToSendEmail, otpCode);

        res.json({
            success: true,
            message: 'Code de vérification envoyé par sms'
        });
    });

    /**
     * Audit complet de la sécurité du compte utilisateur
     */
    getSecurityCheckup = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const securityData = await securityService.getSecurityCheckup(userId);
        res.status(200).json({
            success: true,
            data: securityData
        })
    })

    /**
     * Met à jour un élément de sécurité
     */
    updateSecurity = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { action, data } = req.body;

        let result;
        switch (action) {
            case 'enable_2fa':
                // Logique pour activer la 2FA
                // À implémenter selon votre système 2FA
                break;
            case 'add_backup_email':
                // Ajouter un email de secours
                break;
            case 'add_backup_phone':
                // Ajouter un téléphone de secours
                break;
            case 'verify_email':
                // Renvoyer un email de vérification
                break;
            case 'verify_phone':
                // Renvoyer un SMS de vérification
                break;
            case 'change_password':
                // Changer le mot de passe
                break;
            case 'review_sessions':
                // Réviser les sessions
                break;
            default:
                throw new Error('Action non supportée');
        }

        res.status(200).json({
            success: true,
            data: result
        });
    });

    /**
     * Marque une recommandation comme terminée
     */
    completeCheck = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { checkId } = req.body;

        const result = await securityService.completeSecurityCheck(userId, checkId);

        res.status(200).json(result);
    });

    /**
     * Analyse de sécurité en temps réel pour une connexion
     */
    analyzeLogin = catchAsync(async (req, res, next) => {
        const { userId, deviceFingerprintHash, deviceInfo } = req.body;

        const analysis = await securityService.analyzeLoginSecurity(
            userId,
            deviceFingerprintHash,
            deviceInfo,
        );

        res.status(200).json({
            success: true,
            data: analysis
        });
    });
};

module.exports = new SecurityController();