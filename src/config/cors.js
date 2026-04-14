const isProduction = process.env.NODE_ENV === 'development';

const allowedOrigins = isProduction ? [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:3002',
    'http://localhost:3003',
    'http://localhost:3004',
    'http://localhost:3005',
    'http://localhost:3006',
    'http://localhost:3007',
    'http://localhost:3008',
    'http://localhost:4000',
    'http://localhost:3009',
    'http://localhost:5173'
] : [
    'https://adscity.net',
    'https://auth.adscity.net',
    'https://account.adscity.net',
    'https://policies.adscity.net',
    'https://admin.adscity.net',
    'https://moderator.adscity.net',
    'https://support.adscity.net',
    'https://pay.adscity.net',

    'https://ads.adscity.net'
];

const corsOptions = {
    origin: function (origin, callback) {
        if (!origin) return callback(null, true);

        if (allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            if (!isProduction) {
                console.log('🚫 CORS blocked for origin:', origin);
            }
            callback(new Error('CORS not allowed'), false);
        }
    },
    credentials: true, // ✅ pour envoyer les cookies
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
        'Content-Type',
        'Authorization',
        'x-csrf-token',
        'csrf-token',
        'xsrf-token',
        'X-Requested-With'
    ],
    exposedHeaders: ['set-cookie']
};

module.exports = corsOptions;