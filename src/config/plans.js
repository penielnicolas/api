const { PLAN_TIERS, PLAN_CATEGORIES } = require("../constants/plans");

const PLANS_DATA = [
    {
        CATEGORY: PLAN_CATEGORIES.AUTOMOBILE,
        PLANS: [
            {
                TIER: PLAN_TIERS.STANDARD,
                PRICES: { "1m": 1000, "3m": 2700, "6m": 4800 },
                FEATURES: {
                    "1m": { ads: 3, photos: 5, bumps: 1, boosts: 0 },
                    "3m": { ads: 4, photos: 6, bumps: 3, boosts: 0 },
                    "6m": { ads: 5, photos: 7, bumps: 6, boosts: 0 },
                }
            },
            {
                TIER: PLAN_TIERS.PLUS,
                PRICES: { "1m": 3000, "3m": 8100, "6m": 14400 },
                FEATURES: {
                    "1m": { ads: 7, photos: 10, bumps: 2, boosts: 1 },
                    "3m": { ads: 9, photos: 12, bumps: 6, boosts: 2 },
                    "6m": { ads: 12, photos: 14, bumps: 12, boosts: 3 },
                }
            },
            {
                TIER: PLAN_TIERS.PREMIUM,
                PRICES: { "1m": 7000, "3m": 18900, "6m": 33600 },
                FEATURES: {
                    "1m": { ads: 15, photos: 15, bumps: 4, boosts: 2 },
                    "3m": { ads: 20, photos: 20, bumps: 12, boosts: 4 },
                    "6m": { ads: 25, photos: 25, bumps: 24, boosts: 6 },
                }
            }
        ]
    },

    {
        CATEGORY: PLAN_CATEGORIES.IMMOBILIER,
        PLANS: [
            {
                TIER: PLAN_TIERS.STANDARD,
                PRICES: { "1m": 2000, "3m": 5400, "6m": 9600 },
                FEATURES: {
                    "1m": { ads: 2, photos: 8, bumps: 1, boosts: 0 },
                    "3m": { ads: 3, photos: 10, bumps: 3, boosts: 0 },
                    "6m": { ads: 4, photos: 12, bumps: 6, boosts: 0 },
                }
            },
            {
                TIER: PLAN_TIERS.PLUS,
                PRICES: { "1m": 5000, "3m": 13500, "6m": 24000 },
                FEATURES: {
                    "1m": { ads: 5, photos: 12, bumps: 2, boosts: 1 },
                    "3m": { ads: 7, photos: 16, bumps: 6, boosts: 2 },
                    "6m": { ads: 10, photos: 20, bumps: 12, boosts: 3 },
                }
            },
            {
                TIER: PLAN_TIERS.PREMIUM,
                PRICES: { "1m": 10000, "3m": 27000, "6m": 48000 },
                FEATURES: {
                    "1m": { ads: 10, photos: 20, bumps: 4, boosts: 2 },
                    "3m": { ads: 13, photos: 26, bumps: 12, boosts: 4 },
                    "6m": { ads: 18, photos: 30, bumps: 24, boosts: 6 },
                }
            }
        ]
    },

    {
        CATEGORY: PLAN_CATEGORIES.AUTRES,
        PLANS: [
            {
                TIER: PLAN_TIERS.STANDARD,
                PRICES: { "1m": 500, "3m": 1350, "6m": 2400 },
                FEATURES: {
                    "1m": { ads: 5, photos: 3, bumps: 1, boosts: 0 },
                    "3m": { ads: 6, photos: 6, bumps: 3, boosts: 0 },
                    "6m": { ads: 8, photos: 6, bumps: 6, boosts: 0 },
                }
            },
            {
                TIER: PLAN_TIERS.PLUS,
                PRICES: { "1m": 1500, "3m": 4050, "6m": 7200 },
                FEATURES: {
                    "1m": { ads: 12, photos: 10, bumps: 2, boosts: 1 },
                    "3m": { ads: 15, photos: 12, bumps: 6, boosts: 2 },
                    "6m": { ads: 20, photos: 15, bumps: 12, boosts: 3 },
                }
            },
            {
                TIER: PLAN_TIERS.PREMIUM,
                PRICES: { "1m": 4000, "3m": 10800, "6m": 19200 },
                FEATURES: {
                    "1m": { ads: 25, photos: 15, bumps: 4, boosts: 2 },
                    "3m": { ads: 30, photos: 20, bumps: 12, boosts: 4 },
                    "6m": { ads: 40, photos: 25, bumps: 24, boosts: 6 },
                }
            }
        ]
    }
];

module.exports = PLANS_DATA;