const config = require('../config/gateway');

const swaggerDefinition = {
    openapi: '3.0.0',
    info: {
        title: 'API Gateway - AdsCity.net',
        version: '1.0.0',
        description: 'Documentation complète de l\'API Gateway AdsCity',
        contact: {
            name: 'Support AdsCity',
            email: 'support@adscity.net',
            url: 'https://adscity.net'
        },
        license: {
            name: 'MIT',
            url: 'https://opensource.org/licenses/MIT'
        }
    },
    servers: [
        {
            url: `https://api.adscity.net/v1`,
            description: 'Production server'
        },
        {
            url: `http://localhost:${config.server.port}/v1`,
            description: 'Development server'
        }
    ],
    tags: [
        {
            name: 'Authentication',
            description: 'Endpoints d\'authentification'
        },
        {
            name: 'Users',
            description: 'Gestion des utilisateurs'
        },
        {
            name: 'Ads',
            description: 'Gestion des annonces'
        },
        {
            name: 'Account',
            description: 'Gestion du compte utilisateur'
        },
        {
            name: 'CDN',
            description: 'Gestion des fichiers et uploads'
        }
    ],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT'
            }
        },
        schema: {
            // Schémas communs définis ici
            Error: {
                type: 'object',
                properties: {
                    success: {
                        type: 'boolean',
                        example: false
                    },
                    error: {
                        type: 'string',
                        description: 'Message d\'erreur'
                    },
                    code: {
                        type: 'string',
                        description: 'Code d\'erreur'
                    },
                    details: {
                        type: 'array',
                        items: {
                            type: 'object'
                        }
                    }
                }
            },
            SuccessResponse: {
                type: 'object',
                properties: {
                    success: {
                        type: 'boolean',
                        example: true
                    },
                    data: {
                        type: 'object',
                        description: 'Données de la réponse'
                    },
                    message: {
                        type: 'string',
                        description: 'Message de succès'
                    },
                    meta: {
                        type: 'object',
                        properties: {
                            page: { type: 'integer' },
                            limit: { type: 'integer' },
                            total: { type: 'integer' },
                            totalPages: { type: 'integer' }
                        }
                    }
                }
            }
        }
    }
};

module.exports = swaggerDefinition;