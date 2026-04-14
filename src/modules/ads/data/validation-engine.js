const Joi = require('joi');

class ValidationEngine {
    constructor(schemaService, formComposer) {
        this.schemaService = schemaService;
        this.formComposer = formComposer;
        this.schemas = new Map(); // "${categoryId}:${subcategoryId}" -> Joi schema
    }

    /**
   * Valider les données contre un formulaire
   * @param {string} categoryId - ex: "real-estate"
   * @param {string} subcategoryId - ex: "apartments"
   * @param {Object} data - Les données à valider
   * @param {Object} options - Options (abortEarly, etc)
   * @returns {Object} - { isValid: boolean, errors: Array, data: Object }
   */
    async validate(categoryId, subcategoryId, data, options = {}) {
        const {
            abortEarly = false,
            stripUnknown = true,
            throwOnError = false
        } = options;

        try {
            // 1. Obtenir ou construire le schema de validation
            const schema = await this.getOrBuildSchema(categoryId, subcategoryId);

            // 2. Valider
            const { error, value } = schema.validate(data, {
                abortEarly,
                stripUnknown,
                messages: this.getCustomMessages()
            });

            if (error) {
                if (throwOnError) {
                    throw this.formatValidationError(error);
                }

                return {
                    isValid: false,
                    errors: this.formatErrors(error.details),
                    data: null
                };
            }

            return {
                isValid: true,
                errors: [],
                data: value
            };
        } catch (error) {
            if (throwOnError) {
                throw error;
            }

            return {
                isValid: false,
                errors: [{ general: error.message }],
                data: null
            };
        }
    }

    /**
     * Valider juste une étape (step) du formulaire
     * @param {string} categoryId
     * @param {string} subcategoryId
     * @param {string} stepId - ex: "details-provider"
     * @param {Object} data
     */
    async validateStep(categoryId, subcategoryId, stepId, data, options = {}) {
        const form = await this.formComposer.composeForm(categoryId, subcategoryId);
        const step = form.steps.find(s => s.id === stepId);

        if (!step) {
            throw new Error(`Step "${stepId}" not found`);
        }

        // Construire un schema partiel pour cette étape seulement
        const stepSchema = this.buildFieldsSchema(step.fields);

        const { error, value } = stepSchema.validate(data, {
            abortEarly: options.abortEarly !== false,
            stripUnknown: options.stripUnknown !== false,
            messages: this.getCustomMessages()
        });

        if (error) {
            return {
                isValid: false,
                errors: this.formatErrors(error.details),
                data: null
            };
        }

        return {
            isValid: true,
            errors: [],
            data: value
        };
    }

    /**
     * Valider un champ spécifique
     */
    async validateField(categoryId, subcategoryId, fieldName, value) {
        const form = await this.formComposer.composeForm(categoryId, subcategoryId);

        let fieldDef = null;
        for (const step of form.steps) {
            const f = step.fields.find(fld => fld.name === fieldName);
            if (f) {
                fieldDef = f;
                break;
            }
        }

        if (!fieldDef) {
            throw new Error(`Field "${fieldName}" not found in form`);
        }

        const fieldSchema = this.buildFieldSchema(fieldDef);
        const { error, value: validated } = fieldSchema.validate(value, {
            messages: this.getCustomMessages()
        });

        if (error) {
            return {
                isValid: false,
                errors: this.formatErrors(error.details),
                value: null
            };
        }

        return {
            isValid: true,
            errors: [],
            value: validated
        };
    }

    /**
     * Obtenir ou construire le schema Joi pour une sous-catégorie
     */
    async getOrBuildSchema(categoryId, subcategoryId) {
        const cacheKey = `${categoryId}:${subcategoryId}`;

        if (this.schemas.has(cacheKey)) {
            return this.schemas.get(cacheKey);
        }

        const form = await this.formComposer.composeForm(categoryId, subcategoryId);
        const schema = this.buildSchema(form.steps);

        this.schemas.set(cacheKey, schema);
        return schema;
    }

    /**
     * Construire un schema Joi à partir des étapes du formulaire
     */
    buildSchema(steps) {
        const fieldsSchema = this.buildFieldsSchema(
            steps.flatMap(step => step.fields)
        );

        return fieldsSchema;
    }

    /**
     * Construire le schema pour un ensemble de champs
     */
    buildFieldsSchema(fields) {
        const schemaObj = {};

        for (const field of fields) {
            schemaObj[field.name] = this.buildFieldSchema(field);
        }

        return Joi.object().keys(schemaObj);
    }

    /**
     * Construire le schema Joi pour un champ unique
     */
    buildFieldSchema(field) {
        let schema;

        // Déterminer le type de base
        switch (field.type) {
            case 'text':
                schema = Joi.string().trim();
                break;

            case 'email':
                schema = Joi.string().email({ minDomainSegments: 2 }).trim();
                break;

            case 'tel':
            case 'phone':
                schema = Joi.string().pattern(/^[0-9\s+().-]{10,}$/);
                break;

            case 'number':
            case 'integer':
                schema = Joi.number();
                break;

            case 'checkbox':
                schema = Joi.boolean();
                break;

            case 'checkboxGroup':
            case 'multiselect':
                schema = Joi.array().items(Joi.string());
                break;

            case 'select':
                const options = this.extractSelectOptions(field);
                schema = Joi.string().valid(...options);
                break;

            case 'textarea':
                schema = Joi.string().trim();
                break;

            case 'date':
                schema = Joi.date().iso();
                break;

            case 'file':
                schema = Joi.any(); // Géré spécialement côté file upload
                break;

            case 'map':
            case 'location':
                schema = Joi.object({
                    latitude: Joi.number().min(-90).max(90).required(),
                    longitude: Joi.number().min(-180).max(180).required()
                });
                break;

            case 'hidden':
                schema = Joi.any().optional();
                break;

            default:
                schema = Joi.any();
        }

        // Appliquer les validations du champ
        if (field.validation) {
            schema = this.applyValidationRules(schema, field.validation, field.type);
        }

        // Appliquer required/optional
        if (field.required) {
            schema = schema.required();
        } else {
            schema = schema.optional().allow(null, '');
        }

        // Appliquer des messages personnalisés
        if (field.errorMessage) {
            schema = schema.messages({
                '*': field.errorMessage
            });
        }

        return schema;
    }

    /**
     * Appliquer les règles de validation depuis le champ
     */
    applyValidationRules(schema, validation, fieldType) {
        // String validations
        if (['text', 'email', 'tel', 'textarea'].includes(fieldType)) {
            if (validation.minLength) {
                schema = schema.min(validation.minLength);
            }
            if (validation.maxLength) {
                schema = schema.max(validation.maxLength);
            }
            if (validation.pattern) {
                schema = schema.pattern(new RegExp(validation.pattern));
            }
        }

        // Number validations
        if (['number', 'integer'].includes(fieldType)) {
            if (validation.min !== undefined) {
                schema = schema.min(validation.min);
            }
            if (validation.max !== undefined) {
                schema = schema.max(validation.max);
            }
        }

        // Array validations
        if (['checkboxGroup', 'multiselect'].includes(fieldType)) {
            if (validation.minItems) {
                schema = schema.min(validation.minItems);
            }
            if (validation.maxItems) {
                schema = schema.max(validation.maxItems);
            }
        }

        // File validations
        if (fieldType === 'file') {
            // Note: Files are typically validated server-side
            // This is just for reference count
            if (validation.minFiles) {
                schema = schema.min(validation.minFiles);
            }
            if (validation.maxFiles) {
                schema = schema.max(validation.maxFiles);
            }
        }

        return schema;
    }

    /**
     * Extraire les options valides d'un champ select
     */
    extractSelectOptions(field) {
        if (!field.options) return [];

        return field.options.map(opt => {
            if (typeof opt === 'string') return opt;
            if (opt.value !== undefined) return opt.value;
            return opt;
        });
    }

    /**
     * Formater les erreurs Joi dans un format lisible
     */
    formatErrors(details) {
        return details.map(err => ({
            field: err.path.join('.'),
            message: err.message,
            type: err.type,
            context: err.context
        }));
    }

    /**
     * Formater une erreur de validation complète
     */
    formatValidationError(joiError) {
        const error = new Error('Validation failed');
        error.statusCode = 400;
        error.errors = this.formatErrors(joiError.details);
        return error;
    }

    /**
     * Messages d'erreur personnalisés (en français)
     */
    getCustomMessages() {
        return {
            'string.empty': '{#label} est requis',
            'string.email': '{#label} doit être un email valide',
            'string.min': '{#label} doit avoir au moins {#limit} caractères',
            'string.max': '{#label} ne peut pas dépasser {#limit} caractères',
            'string.pattern.base': '{#label} ne correspond pas au format requis',
            'number.base': '{#label} doit être un nombre',
            'number.min': '{#label} doit être au minimum {#limit}',
            'number.max': '{#label} ne peut pas dépasser {#limit}',
            'date.base': '{#label} doit être une date valide',
            'any.required': '{#label} est requis',
            'any.only': '{#label} doit être l\'une des valeurs: {#valids}'
        };
    }

    /**
     * Invalider le cache pour une sous-catégorie
     */
    invalidateCache(categoryId, subcategoryId) {
        const cacheKey = `${categoryId}:${subcategoryId}`;
        this.schemas.delete(cacheKey);
    }

    /**
     * Invalider tout le cache
     */
    clearCache() {
        this.schemas.clear();
    }
};

module.exports = ValidationEngine;