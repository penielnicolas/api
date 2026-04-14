const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const validator = require('validator');

class AuthValidation {
    createUser = catchAsync(async (req, res, next) => {
        const { firstName, lastName, email, password, phone } = req.body;

        // 🔍 Validation des champs requis
        const requiredFields = { firstName, lastName, email, password };
        const missingFields = Object.entries(requiredFields)
            .filter(([_, value]) => !value || value.trim() === '')
            .map(([key]) => key);

        if (missingFields.length > 0) {
            return next(new AppError(
                `Champs obligatoires manquants: ${missingFields.join(', ')}`,
                400
            ));
        }

        // // 👤 Validation du prénom
        // if (!this.isValidName(firstName)) {
        //     return next(new AppError(
        //         "Le prénom doit contenir entre 2 et 50 caractères alphabétiques",
        //         400
        //     ));
        // }

        // // 👤 Validation du nom
        // if (!this.isValidName(lastName)) {
        //     return next(new AppError(
        //         "Le nom doit contenir entre 2 et 50 caractères alphabétiques",
        //         400
        //     ));
        // }

        // 📧 Validation de l'email
        if (!validator.isEmail(email)) {
            return next(new AppError(
                "Format d'email invalide",
                400
            ));
        }

        // 🔐 Validation du mot de passe
        const passwordValidation = this.validatePassword(password);
        if (!passwordValidation.isValid) {
            return next(new AppError(
                passwordValidation.message,
                400
            ));
        }

        // 📱 Validation optionnelle du téléphone
        if (phone && !this.isValidPhone(phone)) {
            return next(new AppError(
                "Format de téléphone invalide. Utilisez le format international: +33612345678",
                400
            ));
        }

        // ✅ Tout est valide
        next();
    });

    signinWithEmailOrPhone = catchAsync(async (req, res, next) => {
        const { emailOrPhone, password } = req.body;

        // 🔍 Validation des champs requis
        if (!emailOrPhone || !password) {
            return next(new AppError(
                "L'email/téléphone et le mot de passe sont obligatoires",
                400
            ));
        }

        // 🔐 Validation du mot de passe (au moins 1 caractère)
        if (password.trim().length === 0) {
            return next(new AppError(
                "Le mot de passe est requis",
                400
            ));
        }

        // 📧📱 Validation de l'email ou téléphone
        const isEmail = validator.isEmail(emailOrPhone);
        const isPhone = isValidPhone(emailOrPhone);

        if (!isEmail && !isPhone) {
            return next(new AppError(
                "Format d'email ou de téléphone invalide",
                400
            ));
        }

        next();
    });

    whoami = catchAsync(async (req, res, next) => {
        const token = req.cookies['adscity.sid'];

        if (!token) {
            return res.status(200).json({
                authenticated: false,
                message: "Token manquant"
            });
        }

        next();
    });

    signOut = catchAsync(async (req, res, next) => {
        const token = req.cookies['adscity.sid'];

        if (!token) {
            return res.status(200).json({
                authenticated: false,
                message: "Token manquant"
            });
        }

        next();
    });

    forgotPassword = catchAsync(async (req, res, next) => {
        const { email } = req.body;

        // 🔍 Validation des champs requis
        if (!email) {
            return next(new AppError(
                `Email obligatoire`,
                400
            ));
        }

        // 📧 Validation de l'email
        if (!validator.isEmail(email)) {
            return next(new AppError(
                "Format d'email invalide",
                400
            ));
        }


        // ✅ Tout est valide
        next();
    });

    // 🔧 Méthodes de validation helper
    isValidName = (name) => {
        if (typeof name !== 'string') return false;

        const trimmed = name.trim();
        const nameRegex = /^[a-zA-ZÀ-ÿ\s\-']{2,50}$/;

        return nameRegex.test(trimmed) && trimmed.length >= 2 && trimmed.length <= 50;
    };

    validatePassword = (password) => {
        if (typeof password !== 'string') {
            return { isValid: false, message: "Le mot de passe doit être une chaîne de caractères" };
        }

        const trimmed = password.trim();

        // Longueur minimale
        if (trimmed.length < 8) {
            return { isValid: false, message: "Le mot de passe doit contenir au moins 8 caractères" };
        }

        // Longueur maximale
        if (trimmed.length > 128) {
            return { isValid: false, message: "Le mot de passe ne peut pas dépasser 128 caractères" };
        }

        // Complexité (optionnel - selon votre politique de sécurité)
        const hasUpperCase = /[A-Z]/.test(trimmed);
        const hasLowerCase = /[a-z]/.test(trimmed);
        const hasNumbers = /\d/.test(trimmed);
        const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(trimmed);

        if (!hasUpperCase || !hasLowerCase || !hasNumbers || !hasSpecialChar) {
            return {
                isValid: false,
                message: "Le mot de passe doit contenir au moins une majuscule, une minuscule, un chiffre et un caractère spécial"
            };
        }

        // Mot de passe commun (optionnel)
        const commonPasswords = ['password', '12345678', 'qwerty', 'admin', 'azerty'];
        if (commonPasswords.includes(trimmed.toLowerCase())) {
            return { isValid: false, message: "Ce mot de passe est trop commun, veuillez en choisir un autre" };
        }

        return { isValid: true, message: "Mot de passe valide" };
    };

    // 🆕 Validation pour la réinitialisation de mot de passe
    resetPassword = catchAsync(async (req, res, next) => {
        const { email, token, newPassword } = req.body;

        if (!email || !validator.isEmail(email)) {
            return next(new AppError("Email invalide", 400));
        }

        if (!token || token.trim().length < 10) {
            return next(new AppError("Token de réinitialisation invalide", 400));
        }

        const passwordValidation = this.validatePassword(newPassword);
        if (!passwordValidation.isValid) {
            return next(new AppError(passwordValidation.message, 400));
        }

        next();
    });

};

const isValidPhone = (phone) => {
    if (typeof phone !== 'string') return false;

    const trimmed = phone.trim().replace(/\s+/g, '');

    // Côte d'Ivoire
    const regexCI = /^(\+225|0)(1|5|7)\d{8}$/;

    return regexCI.test(trimmed);
};

module.exports = new AuthValidation();
