const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");

class AccountValidation {
    updateName = catchAsync(async (req, res, next) => {
        const { firstName, lastName } = req.body;

        // 🔍 Validation des champs requis
        const requiredFields = { firstName, lastName };
        const missingFields = Object.entries(requiredFields)
            .filter(([_, value]) => !value || value.trim() === '')
            .map(([key]) => key);

        if (missingFields.length > 0) {
            return next(new AppError(
                `Champs obligatoires manquants: ${missingFields.join(', ')}`,
                400
            ));
        }

        // 👤 Validation du prénom
        if (!this.isValidName(firstName)) {
            return next(new AppError(
                "Le prénom doit contenir entre 2 et 50 caractères alphabétiques",
                400
            ));
        }

        // 👤 Validation du nom
        if (!this.isValidName(lastName)) {
            return next(new AppError(
                "Le nom doit contenir entre 2 et 50 caractères alphabétiques",
                400
            ));
        }

        // ✅ Tout est valide
        next();
    });

    updateEmail = catchAsync(async (req, res, next) => {
        const { email } = req.body;

        // Validation des données
        if (!email) {
            return next(new AppError('L\'email est obligatoire', 400));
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

    updatePassword = catchAsync(async (req, res, next) => {
        const { password } = req.body;

        // Validation des données
        if (!password) {
            return next(new AppError('Le mot de passe est obligatoire', 400));
        }

        // 🔐 Validation du mot de passe
        const passwordValidation = this.validatePassword(password);
        if (!passwordValidation.isValid) {
            return next(new AppError(
                passwordValidation.message,
                400
            ));
        }

        // ✅ Tout est valide
        next();
    });

    updateAvatar = catchAsync(async (req, res, next) => { });

    saveAddress = catchAsync(async (req, res, next) => { 
        const { type, street, city, country, label, isDefault = false } = req.body;

        // 🔍 Validation des champs requis
        const requiredFields = { street, city, country };
        const missingFields = Object.entries(requiredFields)
            .filter(([_, value]) => !value || value.trim() === '')
            .map(([key]) => key);

        if (missingFields.length > 0) {
            return next(new AppError(
                `Champs obligatoires manquants: ${missingFields.join(', ')}`,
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
};

module.exports = new AccountValidation();