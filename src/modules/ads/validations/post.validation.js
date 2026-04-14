const { body, validationResult } = require('express-validator');
const { sanitizeObject } = require('../../../utils/sanitize');
const { catchAsync } = require("../../../utils/catch-async");

class PostValidation {
    validateCreate = [
        // Catégorie
        body('category')
            .trim()
            .notEmpty().withMessage('La catégorie est requise')
            .isString().withMessage('La catégorie doit être une chaîne')
            .isLength({ min: 2, max: 50 }).withMessage('Catégorie invalide'),

        // Sous-catégorie
        body('subcategory')
            .trim()
            .notEmpty().withMessage('La sous-catégorie est requise')
            .isString().withMessage('La sous-catégorie doit être une chaîne'),

        // Détails
        body('details.titre_annonce')
            .optional()
            .trim()
            .isLength({ min: 3, max: 100 }).withMessage('Le titre doit faire entre 3 et 100 caractères')
            .matches(/^[^<>{}[\]\\]+$/).withMessage('Le titre contient des caractères invalides'),

        body('details.description')
            .optional()
            .trim()
            .isLength({ min: 10, max: 5000 }).withMessage('La description doit faire entre 10 et 5000 caractères'),

        body('details.prix')
            .optional()
            .isNumeric().withMessage('Le prix doit être un nombre')
            .isInt({ min: 0, max: 100000000 }).withMessage('Prix invalide'),

        // Prix négociable
        body('details.prix_negociable')
            .optional()
            .isBoolean().withMessage('prix_negociable doit être un booléen')
            .toBoolean(),

        // Localisation
        body('location.city')
            .trim()
            .notEmpty().withMessage('La ville est requise')
            .isLength({ min: 2, max: 100 }),

        body('location.country')
            .trim()
            .notEmpty().withMessage('Le pays est requis')
            .isLength({ min: 2, max: 100 }),

        body('location.street')
            .optional()
            .trim()
            .isLength({ max: 200 }),

        // Images
        body('images')
            .optional()
            .isArray().withMessage('Les images doivent être un tableau')
            .custom((images) => {
                if (images && images.length > 20) {
                    throw new Error('Maximum 20 images');
                }
                return true;
            }),

        // Store ID (optionnel)
        body('storeId')
            .optional()
            .isString(),

        // Middleware de vérification des erreurs
        (req, res, next) => {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({
                    success: false,
                    errors: errors.array()
                });
            }

            // Sanitize les données après validation
            req.body = sanitizeObject(req.body, ['images', 'password']);
            next();
        }
    ];

    // Validation pour la sauvegarde d'annonce
    validateSave = [
        body('postId')
            .notEmpty().withMessage('ID de l\'annonce requis')
            .isString(),
        (req, res, next) => {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ success: false, errors: errors.array() });
            }
            next();
        }
    ];
};

module.exports = new PostValidation();