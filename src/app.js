const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');

/*************************************************************/
const corsOptions = require('./config/cors');
/*************************************************************/
/* MODULES */
/*************************************************************/
const app = require('./modules/app/routes/app.route');
const auth = require('./modules/auth/routes/auth.route');
const account = require('./modules/account/routes/account.route');
const ads = require('./modules/ads/routes/ad.route');
const support = require('./modules/adscity-support/routes/support.route');
const moderation = require('./modules/moderation/routes/moderation.route');
const pay = require('./modules/pay/routes/pay.route');

const realty = require('./modules/adscity-realty/routes/realty.route');
const market = require('./modules/adscity-market/routes/market.route');
const partnerMarket = require('./modules/adscity-partner-market/routes/partner.market.route');
// const auto = require('./modules/auto/routes/auto.route');

const services = require('./modules/adscity-services/routes/service.route');

const analytics = require('./modules/analytics/routes/analytics.route');
/*************************************************************/

/*************************************************************/
const admin = require('./routes/admin.route');
/*************************************************************/

/*************************************************************/
const uploads = require('./modules/uploads/uploads.routes');
/*************************************************************/
const locations = require('./routes/locations.route');
/*************************************************************/

/*************************************************************/
// const push = require('./routes/push.route');
/*************************************************************/

/*************************************************************/
// const help = require('./routes/help.route');
/*************************************************************/

/*************************************************************/
const csrfRoute = require('./routes/csrf.route');
/*************************************************************/


const router = express.Router();

// ⚙️ Middlewares nécessaires
router.use(express.json());
router.use(express.urlencoded({ extended: true }));
router.use(cookieParser());
router.use(helmet());
router.use(cors(corsOptions));
router.use(morgan("dev"));
// router.use(session(sessionOptions));

router.use((req, res, next) => {
    const contentType = req.headers['content-type'] || '';
    if (contentType.includes('multipart/form-data')) {
        return next();
    }
    express.json()(req, res, next);
});


// Health check
router.get('/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        message: 'AdsCity API Gateway is running',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
    });
});



router.use('/locations', locations);

// router.use('/push', push);

// START MODULE ROUTES HERE
router.use('/app', app);

/* ------- ADACITY ANNONCES ------- */
router.use('/ads', ads);

router.use('/auth', auth);
router.use('/account', account);
// router.use('/market', market);
// router.use('/partner-market', partnerMarket);
// router.use('/realty', realty);

/* ------- ADACITY SERVICES ------- */
// router.use('/services', services);

router.use('/analytics', analytics);
// CLOSE MODULE ROUTES HERE



router.use('/uploads', uploads);
// router.use('/admin', admin);
router.use('/csrf', csrfRoute);
router.use('/support', support);
router.use('/moderation', moderation);
router.use('/payments', pay);

// router.use('/auto', auto);


module.exports = router;