const isProduction = process.env.NODE_ENV === 'production';

const sessionOptions = {
    name: 'adscity.sid',
    secret: process.env.SESSION_SECRET || (isProduction ? 'change-this-in-production' : 'dev-secret'),
    resave: false,
    saveUninitialized: false,
    cookie: {
        domain: isProduction ? '.adscity.net' : 'localhost',
        secure: isProduction, // true en production, false en dev
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000,
        sameSite: isProduction ? 'none' : 'lax', // 'none' en prod, 'lax' en dev
        path: '/'
    }
};

module.exports = sessionOptions;