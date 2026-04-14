const { validationResult } = require("express-validator");
const { getServiceFromHost } = require("../../../middlewares/auth");
const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const authService = require("../services/auth.service");

class AuthController {
    signinWithEmailOrPhone = catchAsync(async (req, res, next) => {
        const { emailOrPhone, password, rememberMe, deviceInfo, deviceFingerprint } = req.body;

        const result = await authService.signinWithEmailOrPhone(emailOrPhone, password, rememberMe, deviceInfo, deviceFingerprint, req, res);

        if (!result.success) {
            return next(new AppError("Echec de connexion", 400));
        }

        res.status(200).json({
            success: true,
            message: 'Connexion réussie',
            user: result.user,
            security: result.security,
            session: result.session
        });
    });

    createUser = catchAsync(async (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return next(new AppError('Données invalides', 400, errors.array()));
        }

        const { email, password, phoneNumber, firstName, lastName, captchaToken } = req.body;

        const signupData = {
            email,
            password,
            phoneNumber,
            firstName,
            lastName,
            captchaToken,
            req
        }

        const result = await authService.createUser(signupData, req);

        if (!result.success) {
            return next(new AppError("Echec de création de l'utilisateur", 400))
        }

        res.status(200).json({
            success: true,
            status: 'success',
            message: 'Inscription réussie. Veuillez vérifier votre email.',
            user: {
                user: result.user,
                email: result.email, // Inclure l'email dans la réponse
                phone: result.phoneNumber // Inclure le phone dans la réponse
            }
        });
    });

    whoami = catchAsync(async (req, res) => {
        const token = req.cookies['adscity.sid'];

        const result = await authService.whoami(token, res);

        if (!result.success) {
            return next(new AppError("Token manquant", 400))
        }

        res.status(200).json({
            success: true,
            authenticated: result.authenticated,
            service: getServiceFromHost(req.headers.host),
            user: result.session.user,
            session: {
                expiresAt: result.session.expiresAt,
                lastActivity: result.session.lastActivity
            }
        });
    });

    signOut = catchAsync(async (req, res) => {
        const token = req.cookies['adscity.sid'];
        const userId = req.user.id;

        const result = await authService.signOut(token, userId, res);
        if (result.success) {
            res.status(200).json({
                success: true,
                message: userId ? 'Déconnexion réussie de tous les appareils' : 'Déconnexion réussie'
            });
        }
    });

    forgotPassword = catchAsync(async (req, res, next) => {
        const { email, captchaToken } = req.body;

        const result = await authService.forgotPassword(email, captchaToken, req);

        if (!result.success) {
            return next(new AppError("Echec de l'envoi du mail", 400));
        }

        res.json({
            success: true,
            status: 'success',
            message: 'Si cet email existe, un lien de réinitialisation a été envoyé.'
        });
    });

    resetPassword = catchAsync(async (req, res, next) => {
        const { token, password, captchaToken } = req.body;

        const result = await authService.resetPassword(token, password, captchaToken, req);

        if (!result.success) {
            return next(new AppError("Echec de réinitialisation", 400));
        }

        res.status(200).json({
            success: true,
            message: "Mot de passe réinitialisé avec succès"
        });
    });

    verifyEmailOTPCode = catchAsync(async (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return next(new AppError('Données invalides', 400, errors.array()));
        }

        const { email, code } = req.body;

        const result = await authService.verifyEmailOTPCode(email, code);

        if (!result.success) {
            return next(new AppError("Echec de vérification", 400))
        }

        res.status(200).json({
            success: true,
            message: 'Email vérifié avec succès',
            user: result.user,
            nextStep: result.nextStep
        });
    });

    verifyPhoneOTPCode = catchAsync(async (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return next(new AppError('Données invalides', 400, errors.array()));
        }

        const { phone, code } = req.body;

        const result = await authService.verifyPhoneOTPCode(phone, code);

        if (!result.success) {
            return next(new AppError("Echec de vérification", 400))
        }

        res.status(200).json({
            success: true,
            message: 'Numéro de téléphone vérifié avec succès',
            nextStep: 'signin'
        });
    });

    sendPhoneOTPCode = catchAsync(async (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return next(new AppError('Données invalides', 400, errors.array()));
        }

        const { email, phone } = req.body;

        console.log("📱 Envoi OTP Phone:", { email, phone });

        if (!email || !phone) {
            return next(new AppError('Email et numéro de téléphone requis', 400));
        }

        const result = await authService.sendPhoneOTPCode(email, phone, req);

        if (!result.success) {
            return next(new AppError("Echec de l'envoi du code par sms", 400));
        }

        res.status(200).json({
            success: true,
            status: 'success',
            message: 'Code de vérification envoyé avec succès',
        });
    });

    verifyEmailWithToken = catchAsync(async (req, res, next) => {
        const { token, email } = req.body;

        if (!token || !email) {
            return next(new AppError('Token et email sont requis', 400));
        }

        const result = await authService.verifyEmailWithToken(token, email);
        if (!result.success) {
            return next(new AppError('Echec de vérification', 400));
        }

        res.status(200).json({
            success: true,
            message: 'Email vérifié avec succès',
            data: {
                email: result.email,
                verified: result.verified
            }
        });
    });

    sendRecoveryCode = catchAsync(async (req, res, next) => {
        const { phone } = req.body;

        if (!phone) {
            return next(new AppError('Le numéro de téléphone requis', 400));
        }

        const result = await authService.sendRecoveryCode(phone, req);
        res.status(200).json({
            success: true,
            status: 'success',
            message: 'Code de vérification envoyé avec succès',
        });
    });

    verifyRecoveryCode = catchAsync(async (req, res, next) => {
        const { phone, code } = req.body;
        const result = await authService.verifyRecoveryCode(phone, code);
        res.status(200).json({
            success: true,
            email: result.email
        });
    });

    verifyEmail = catchAsync(async (req, res, next) => {
        const { token, email } = req.query;

        if (!token || !email) {
            return next(new AppError('Token et email requis', 400));
        }

        const result = await authService.verifyEmail(token, email, req);

        if (!result.success) {
            return next(new AppError(result.message, 400));
        }

        res.status(200).json({
            success: true,
            message: 'Email vérifié avec succès'
        });
    });
};

module.exports = new AuthController();