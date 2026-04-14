const { AppError } = require("../utils/app-error");

/**
 * Middleware de validation générique basé sur Joi.
 * validate(schema, type = "body")
 *
 * @param {Joi.Schema} schema  - Le schéma de validation
 * @param {"body"|"query"|"params"} [type="body"] - La partie à valider
 */
module.exports = function validate(schema, type = "body") {
    return (req, res, next) => {
        const data = req[type];

        const { error, value } = schema.validate(data, {
            abortEarly: false,
            stripUnknown: true,
            convert: true
        });

        if (error) {
            const details = error.details.map((d) => d.message);

            return next(
                new AppError(
                    `Données invalides (${type}) : ${details.join(", ")}`,
                    400
                )
            );
        }

        // On stocke les données validées dans l’objet req.*
        if (type === "body") req.validatedBody = value;
        if (type === "query") req.validatedQuery = value;
        if (type === "params") req.validatedParams = value;

        next();
    };
};
