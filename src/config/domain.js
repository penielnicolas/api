module.exports = {
    MAIN: {
        name: 'adscity.net',
        cors: ['https://adscity.net', 'https://www.adscity.net'],
        features: ['auth', 'ads', 'search']
    },
    AUTH: {
        name: 'auth.adscity.net',
        cors: ['https://auth.adscity.net'],
        features: ['authentication', 'sessions', 'oauth']
    },
    ACCOUNT: {
        name: 'account.adscity.net',
        cors: ['https://account.adscity.net'],
        features: ['profile', 'settings', 'billing']
    },
    ADS: {
        name: 'ads.adscity.net',
        cors: ['https://ads.adscity.net'],
        features: ['ad_management', 'analytics']
    },
    PHARMA: {
        name: 'pharma.adscity.net',
        cors: ['https://pharma.adscity.net'],
        features: ['pharma_products', 'prescriptions', 'compliance'],
        compliance: true
    },
    BEAUTY: {
        name: 'beauty.adscity.net',
        cors: ['https://beauty.adscity.net'],
        features: ['beauty_products', 'appointments', 'reviews']
    }
};