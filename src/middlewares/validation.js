const { AppError } = require("../utils/app-error");

exports.validateSchema = (schema) => {
    return (req, res, next) => {
        if (!schema || typeof schema.safeParse !== "function") {
            console.error("❌ Schema invalide ou non-Zod :", schema);
            return res.status(500).json({ message: "Erreur interne : schéma invalide" });
        }

        const result = schema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                message: "Erreur de validation",
                errors: Array.isArray(result.error?.errors)
                    ? result.error.errors.map(e => ({
                        path: e.path.join("."),
                        message: e.message
                    }))
                    : [{ path: "global", message: result.error?.message || "Validation échouée" }]
            });
        }

        req.validatedData = result.data; // ✅ données validées
        next();
    };
};

const cleanMessage = (message) => {
    if (typeof message !== 'string') return '';

    return message
        .trim()
        .replace(/[\x00-\x09\x0B-\x0C\x0E-\x1F\x7F]/g, '')
        .replace(/\s+/g, ' ')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .substring(0, 1000);
};

exports.validateMessageInput = (input) => {
    const errors = [];

    // ✅ Validation du type
    if (typeof input !== 'string') {
        errors.push('Le message doit être une chaîne de caractères');
        return { isValid: false, errors, cleaned: '' };
    }

    // ✅ Validation de la longueur
    if (input.length === 0) {
        errors.push('Le message ne peut pas être vide');
    }

    if (input.length > 1000) {
        errors.push('Le message est trop long (maximum 1000 caractères)');
    }

    // ✅ Détection de contenu suspect
    const suspiciousPatterns = [
        /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, // Balises script
        /javascript:/gi, // Protocole javascript
        /on\w+\s*=/gi, // Événements HTML
        /<\/?\w+.*?>/gi, // Balises HTML
        /&lt;script|&lt;iframe|&lt;object/gi, // Encodé
        /data:/gi, // URLs data
        /vbscript:/gi, // VBScript
        /expression\(/gi, // CSS expressions
    ];

    suspiciousPatterns.forEach((pattern, index) => {
        if (pattern.test(input)) {
            errors.push(`Contenu suspect détecté dans le message`);
        }
    });

    // ✅ Détection de spam potentiel
    const spamIndicators = [
        /(http|https|ftp):\/\/[^\s]+/g, // URLs
        /[\w\.-]+@[\w\.-]+\.\w+/g, // Emails
        /(\b04[0-9]{8}\b|\b05[0-9]{8}\b|\b06[0-9]{8}\b|\b07[0-9]{8}\b)/g, // Téléphones FR
        /(bit\.ly|goo\.gl|tinyurl|t\.co)/gi, // Raccourcisseurs d'URL
    ];

    spamIndicators.forEach((pattern) => {
        if (pattern.test(input)) {
            errors.push('Les liens et coordonnées ne sont pas autorisés dans les messages');
        }
    });

    const cleaned = cleanMessage(input);

    return {
        isValid: errors.length === 0,
        errors,
        cleaned,
        originalLength: input.length,
        cleanedLength: cleaned.length
    };
}

exports.validateTransaction = (req, res, next) => {
    const { amount } = req.body;

    if (!amount || isNaN(amount) || amount <= 0) {
        return next(new AppError('Montant invalide', 400));
    }

    next();
};