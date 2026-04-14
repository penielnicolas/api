const cloudinary = require('cloudinary').v2;

// ✅ Vérification des variables d'environnement
const requiredEnvVars = [
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET'
];

const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

if (missingVars.length > 0) {
    console.error('❌ Variables Cloudinary manquantes:', missingVars);
    throw new Error(`Variables d'environnement Cloudinary manquantes: ${missingVars.join(', ')}`);
}

// ✅ Configuration de Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true
});

// ✅ Test de connexion
const testCloudConnection = async () => {
    console.log('🚀 === TEST DE CONNEXION CLOUDINARY ===\n');

    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
        throw new Error('Configuration Cloudinary incomplète');
    }

    try {
        const result = await cloudinary.api.ping();
        console.log('✅ Connexion Cloudinary réussie');
        return result;
    } catch (error) {
        console.error('❌ Erreur connexion Cloudinary:', error.message);
        throw error;
    }
};

// ✅ Vérifier que la configuration est valide
const validateCloudinaryConfig = () => {
    const config = cloudinary.config();
    if (!config.cloud_name || !config.api_key || !config.api_secret) {
        throw new Error('Configuration Cloudinary incomplète');
    }
    console.log('✅ Configuration Cloudinary validée');
};

module.exports = {
    cloudinary,
    testCloudConnection,
    validateCloudinaryConfig
};