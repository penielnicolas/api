const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
const path = require('path');
const swaggerDefinition = require('../swagger/swagger.config');

// Options pour swagger-jsdoc
const options = {
    swaggerDefinition,
    apis: [
        path.join(__dirname, '../../swagger/*.docs.js'),
        path.join(__dirname, '../routes/v1/**/*.js')
    ],
};

const specs = swaggerJsdoc(options);

// Middleware de configuration Swagger UI
const swaggerOptions = {
    customCss: `
      .swagger-ui .topbar { display: none }
      .swagger-ui .information-container { background: #f5f5f5; padding: 20px; }
      .swagger-ui .scheme-container { background: #ffffff; }
      .swagger-ui .btn.authorize { background-color: #0066cc; }
    `,
    customSiteTitle: "API AdsCity - Documentation",
    customfavIcon: "/favicon.ico",
    swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
        filter: true,
        showExtensions: true,
        showCommonExtensions: true,
    }
};

module.exports = {
    swaggerUi,
    specs,
    swaggerOptions
};