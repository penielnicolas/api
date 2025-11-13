const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');

const { catchAsync } = require('./utils/catch-async');

/*************************************************************/
const corsOptions = require('./config/cors');
/*************************************************************/

/*************************************************************/
const auth = require('./modules/auth/auth');
/*************************************************************/

/*************************************************************/
const admin = require('./modules/admin/admin');
/*************************************************************/

/*************************************************************/
const account = require('./modules/account/account');
/*************************************************************/

/*************************************************************/
const ads = require('./modules/ads/ads');
/*************************************************************/

/*************************************************************/
const help = require('./modules/help/help');
/*************************************************************/

/*************************************************************/
const csrfRoute = require('./routes/v1/csrf/csrf.route');
/*************************************************************/

/*************************************************************/
const walletRoute = require('./routes/v1/wallet/wallet.route');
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

// Health check
router.get('/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        message: 'AdsCity API Gateway is running',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
    });
});

/*************************************************************/
/******************MAIN ADSCITY.NET API GETWAY****************/

/********************auth.adscity.net*************************/
router.use('/auth', auth);
/*************************************************************/

/********************account.adscity.net**********************/
router.use('/account', account);
/*************************************************************/

/********************admin.adscity.net*************************/
router.use('/admin', admin);
/*************************************************************/

/********************support.adscity.net**********************/
router.use('/help', help);
/*************************************************************/

/********************pay.adscity.net**************************/
router.use('/wallet', walletRoute);
/*************************************************************/

/******************routes publiques***************************/
router.get('/search/preview', catchAsync(async (req, res, next) => {
    const { tab = 'all', q: searchQuery = '' } = req.query;

    // Simuler des résultats basés sur le sous-domaine
    const previewResults = generatePreviewResults(tab, searchQuery);

    console.log('🔍 Preview results for:', { tab, searchQuery, count: previewResults.length });

    res.json({
        success: true,
        tab,
        query: searchQuery,
        results: previewResults,
        count: previewResults.length
    });
}));


/*************************************************************/
/**********************CONNECTED APPS*************************/

/*********************ads.adscity.net*************************/
router.use('/ads', ads);
/*************************************************************/

/*************************************************************/
/*************************************************************/

router.use('/csrf', csrfRoute);

module.exports = router;

function generatePreviewResults(tab, query) {
    const normalizedQuery = query?.toLowerCase() || '';

    // Templates par catégorie (version étendue avec vos nouveaux tabs)
    const templates = {
        ads: {
            titles: [
                `${query} - Neuf sous garantie`,
                `Vente ${query} d'occasion`,
                `${query} Professionnel - Excellent état`,
                `Urgent: ${query} à saisir`,
                `Collection ${query} - Modèles rares`
            ],
            descriptions: [
                `Annonce vérifiée - ${query} en parfait état. Livraison possible.`,
                `Vends ${query} pour cause de renouvellement. Fonctionne parfaitement.`,
                `Professionnel vend ${query}. Facture et garantie incluses.`,
                `${query} disponible immédiatement. Prix négociable.`,
                `Collectionneur cède ${query}. Pièces authentiques et complètes.`
            ],
            sources: [
                'AdsCity - Annonces Vérifiées',
                'AdsCity - Professionnels',
                'AdsCity - Particuliers',
                'AdsCity - Urgent',
                'AdsCity - Collection'
            ]
        },
        jobs: {
            titles: [
                `CDI: ${query} - Paris`,
                `Urgent: ${query} H/F - Toulouse`,
                `Alternance ${query} - Lyon`,
                `Freelance ${query} - Remote`,
                `Stage ${query} - Bordeaux`
            ],
            descriptions: [
                `Entreprise recrute ${query}. CDI, salaire attractif, avantages.`,
                `Cabinet recherche ${query} pour mission longue durée.`,
                `Start-up recrute ${query} en alternance. Formation offerte.`,
                `Mission freelance ${query}. Télétravail possible.`,
                `Stage ${query} de 6 mois. Rémunération + primes.`
            ],
            sources: [
                'AdsCity Emplois - CDI',
                'AdsCity Emplois - Freelance',
                'AdsCity Emplois - Alternance',
                'AdsCity Emplois - Stage',
                'AdsCity Emplois - Urgent'
            ]
        },
        beauty: {
            titles: [
                `Soin ${query} - Professionnel`,
                `Produit ${query} - Bio & Naturel`,
                `Coiffure ${query} - Expert`,
                `Maquillage ${query} - Nouveauté`,
                `Soin ${query} - Spa & Bien-être`
            ],
            descriptions: [
                `Institut propose soin ${query}. Résultat garanti, produits haut de gamme.`,
                `Produit ${query} 100% naturel. Certifié bio, sans parabènes.`,
                `Coiffeur expert pour ${query}. Technique moderne, conseil personnalisé.`,
                `Nouvelle collection ${query}. Limited edition, qualité professionnelle.`,
                `Soin ${query} relaxant. Ambiance spa, moment de détente assuré.`
            ],
            sources: [
                'BeautyCity - Instituts',
                'BeautyCity - Produits Bio',
                'BeautyCity - Coiffure',
                'BeautyCity - Maquillage',
                'BeautyCity - Spa'
            ]
        },
        pharma: {
            titles: [
                `Médicament ${query} - Pharmacie`,
                `Soin ${query} - Parapharmacie`,
                `Produit ${query} - Bien-être`,
                `Traitement ${query} - Expert`,
                `Complément ${query} - Naturel`
            ],
            descriptions: [
                `Médicament ${query} disponible en pharmacie. Ordonnance si nécessaire.`,
                `Soin ${query} en parapharmacie. Conseil pharmaceutique gratuit.`,
                `Produit ${query} pour le bien-être. Testé dermatologiquement.`,
                `Traitement ${query} recommandé par les experts. Efficacité prouvée.`,
                `Complément alimentaire ${query}. 100% naturel, sans effets secondaires.`
            ],
            sources: [
                'PharmaCity - Médicaments',
                'PharmaCity - Parapharmacie',
                'PharmaCity - Bien-être',
                'PharmaCity - Traitements',
                'PharmaCity - Compléments'
            ]
        },
        housing: {
            titles: [
                `Appartement ${query} - Centre ville`,
                `Maison ${query} - Secteur calme`,
                `Location ${query} - Meublé`,
                `Colocation ${query} - Étudiant`,
                `Studio ${query} - Moderne`
            ],
            descriptions: [
                `Superbe ${query} rénové. Proche commodités. DPE A.`,
                `${query} familial avec jardin. Quartier recherché.`,
                `Location ${query} meublé. Loyer attractif. Charges comprises.`,
                `Colocation ${query} étudiante. Ambiance conviviale, proche université.`,
                `Studio ${query} moderne. Équipement neuf, internet fibre.`
            ],
            sources: [
                'HousingCity - Appartements',
                'HousingCity - Maisons',
                'HousingCity - Locations',
                'HousingCity - Colocations',
                'HousingCity - Studios'
            ]
        },
        market: {
            titles: [
                `Produit ${query} - Supermarché`,
                `Alimentation ${query} - Bio`,
                `Épicerie ${query} - Fine`,
                `Boisson ${query} - Spécialité`,
                `Produit ${query} - Local`
            ],
            descriptions: [
                `Produit ${query} disponible en supermarché. Prix promo cette semaine.`,
                `Alimentation ${query} 100% bio. Circuit court, producteurs locaux.`,
                `Épicerie fine ${query}. Produit d'exception, qualité premium.`,
                `Boisson ${query} de spécialité. Saveur unique, fabrication artisanale.`,
                `Produit ${query} local. Soutien aux producteurs régionaux.`
            ],
            sources: [
                'MarketCity - Supermarchés',
                'MarketCity - Bio',
                'MarketCity - Épicerie Fine',
                'MarketCity - Boissons',
                'MarketCity - Produits Locaux'
            ]
        }
    };

    // Générer des résultats réalistes selon le tab
    switch (tab) {
        case 'ads':
            return generateCategoryResults(templates.ads, normalizedQuery, 5, tab);

        case 'jobs':
            return generateCategoryResults(templates.jobs, normalizedQuery, 4, tab);

        case 'beauty':
            return generateCategoryResults(templates.beauty, normalizedQuery, 4, tab);

        case 'pharma':
            return generateCategoryResults(templates.pharma, normalizedQuery, 3, tab);

        case 'housing':
            return generateCategoryResults(templates.housing, normalizedQuery, 4, tab);

        case 'market':
            return generateCategoryResults(templates.market, normalizedQuery, 3, tab);

        case 'all':
            // Mélanger les résultats de toutes les catégories
            const allResults = [];
            Object.keys(templates).forEach(category => {
                allResults.push(...generateCategoryResults(templates[category], normalizedQuery, 2, category));
            });
            return shuffleArray(allResults).slice(0, 8);

        default:
            return [{
                title: `Résultats pour "${query}"`,
                description: `Recherchez dans toutes les catégories AdsCity`,
                source: 'AdsCity Search',
                url: `/search?q=${encodeURIComponent(query)}`
            }];
    }
}

// Fonction helper pour générer les résultats par catégorie
// CORRECTION dans generateCategoryResults
function generateCategoryResults(template, query, count, category) { // Ajouter category en paramètre
    const results = [];

    for (let i = 0; i < count; i++) {
        const titleIndex = i % template.titles.length;
        const descIndex = i % template.descriptions.length;
        const sourceIndex = i % template.sources.length;

        results.push({
            title: template.titles[titleIndex].replace('${query}', query),
            description: template.descriptions[descIndex].replace('${query}', query),
            source: template.sources[sourceIndex],
            url: `/category/${category}/item-${i + 1}?q=${encodeURIComponent(query)}`, // Utiliser category
            price: generateRealisticPrice(category), // Utiliser category
            location: generateRealisticLocation(),
            rating: (4 + Math.random()).toFixed(1),
            reviews: Math.floor(Math.random() * 150),
            image: `https://picsum.photos/200/150?random=${i}`,
            verified: Math.random() > 0.3,
            urgent: Math.random() > 0.7,
            date: generateRecentDate()
        });
    }

    return results;
}

// Fonctions utilitaires pour plus de réalisme
function generateRealisticPrice(category) {
    const priceRanges = {
        ads: { min: 10, max: 500 },
        jobs: { min: 25000, max: 80000 },
        beauty: { min: 15, max: 200 },
        pharma: { min: 5, max: 80 },
        housing: { min: 400, max: 2000 },
        market: { min: 2, max: 50 }
    };

    const range = priceRanges[category] || priceRanges.ads;
    const price = Math.floor(Math.random() * (range.max - range.min) + range.min);

    // Format selon la catégorie
    switch (category) {
        case 'jobs':
            return `${price.toLocaleString()}€/an`;
        case 'housing':
            return `${price.toLocaleString()}€/mois`;
        case 'beauty':
        case 'pharma':
            return `${price.toLocaleString()}€`;
        default:
            return `${price.toLocaleString()}€`;
    }
}

function generateRealisticLocation() {
    const cities = ['Paris', 'Lyon', 'Marseille', 'Toulouse', 'Bordeaux', 'Lille', 'Nantes', 'Strasbourg'];
    return cities[Math.floor(Math.random() * cities.length)];
}

function generateRecentDate() {
    const daysAgo = Math.floor(Math.random() * 30); // Dans les 30 derniers jours
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    return date.toISOString().split('T')[0];
}

function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}