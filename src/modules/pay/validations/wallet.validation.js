const Joi = require("joi");

const walletSchema = {
    setupPin: Joi.object({
        pinCode: Joi.string()
            .pattern(/^\d{4,6}$/)
            .required()
            .messages({
                'string.pattern.base': 'PIN invalide (4 à 6 chiffres)',
                'any.required': 'PIN requis'
            })
    }),
    deposit: Joi.object({
        amount: Joi.number().positive().required(),
        externalId: Joi.string().optional(),
        metadata: Joi.object().optional(),
    }),

    withdraw: Joi.object({
        amount: Joi.number().positive().required(),
    }),

    escrowBlock: Joi.object({
        amount: Joi.number().positive().required(),
        reference: Joi.string().required(),
    }),

    escrowRelease: Joi.object({
        amount: Joi.number().positive().required(),
        reference: Joi.string().required(),
        receiverId: Joi.string().required(),
    }),

    escrowRefund: Joi.object({
        amount: Joi.number().positive().required(),
        reference: Joi.string().required(),
    }),

    payPlan: Joi.object({
        amount: Joi.number().positive().required(),
        planId: Joi.string().required(),
    }),
};

module.exports = walletSchema;
