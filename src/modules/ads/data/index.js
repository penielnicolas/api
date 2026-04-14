const adsCategories = [

    // ── 1. Mode & Beauté ───────────────────────────────────────
    {
        name: 'Mode & Beauté',
        slug: 'fashion-and-beauty',
        image: 'fashion-and-beauty.png',
        tier: 'PUBLIC',
        baseQuota: 3,
        proQuota: 20,
        unitPrice: 500,
        requiresVerification: false,
        // Escrow parent
        escrowMode: 'OPTIONAL',
        escrowRate: 0.025,
        escrowReleaseDelay: '48h après confirmation',
        escrowSplitPayment: false,
        level: 1,
        children: [
            { name: 'Vêtements homme', slug: 'men-clothing', tier: 'PUBLIC', level: 2 },
            { name: 'Vêtements femme', slug: 'women-clothing', tier: 'PUBLIC', level: 2 },
            { name: 'Chaussures homme', slug: 'men-shoes', tier: 'PUBLIC', level: 2 },
            { name: 'Chaussures femme', slug: 'women-shoes', tier: 'PUBLIC', level: 2 },
            { name: 'Sacs & Accessoires', slug: 'bags-accessories', tier: 'PUBLIC', level: 2 },
            {
                // Bijoux = valeur élevée → RECOMMENDED
                name: 'Montres & Bijoux', slug: 'watches-jewelry', tier: 'PREMIUM',
                escrowMode: 'RECOMMENDED', level: 2
            },
            { name: 'Cosmétique & Parfums', slug: 'cosmetics-perfumes', tier: 'PUBLIC', level: 2 },
        ],
    },

    // ── 2. Immobilier ──────────────────────────────────────────
    {
        name: "Immobilier",
        slug: "real-estate",
        image: "real-estate.png",
        tier: "PREMIUM",
        baseQuota: 0,
        proQuota: 15,
        unitPrice: 2500,
        requiresVerification: true,
        escrowMode: "OPTIONAL",
        verificationBadge: true,
        agentCertified: true,
        escrowRate: 0.010,
        escrowReleaseDelay: "72h après état des lieux",
        escrowSplitPayment: false,
        level: 1,
        children: [
            {
                name: "Villas",
                slug: "villas",
                tier: "PREMIUM",
                level: 2
            },
            {
                name: "Terrains",
                slug: "land",
                tier: "PREMIUM",
                escrowReleaseDelay: "7 jours après signature",
                level: 2
            },
            {
                name: "Terrains agricoles",
                slug: "agricultural-land",
                tier: "PREMIUM",
                escrowReleaseDelay: "7 jours après signature",
                level: 2
            },
            {
                name: "Appartements",
                slug: "apartments",
                tier: "PREMIUM",
                level: 2
            },
            {
                name: "Appartements meublés",
                slug: "furnished-apartments",
                tier: "PREMIUM",
                escrowReleaseDelay: "48h après remise des clés",
                level: 2
            },
            {
                name: "Immeubles",
                slug: "buildings",
                tier: "PREMIUM",
                level: 2
            },
            {
                name: "Bureaux & Commerces",
                slug: "office-business",
                tier: "BUSINESS",
                escrowReleaseDelay: "7 jours après signature",
                level: 2
            },
            {
                name: "Chambres",
                slug: "rooms",
                tier: "PREMIUM",
                level: 2
            },
            {
                name: "Colocation",
                slug: "shared-rent",
                tier: "PREMIUM",
                escrowMode: "RECOMMENDED",
                escrowReleaseDelay: "48h après état des lieux",
                level: 2
            }
        ]
    },

    // ── 3. Automobile ──────────────────────────────────────────
    {
        name: 'Automobile',
        slug: 'auto',
        image: 'auto.png',
        tier: 'PREMIUM',
        baseQuota: 1,
        proQuota: 10,
        unitPrice: 2000,
        requiresVerification: true,  // Auto-true car MANDATORY
        // Escrow parent
        escrowMode: 'MANDATORY',
        escrowRate: 0.015,
        escrowReleaseDelay: '48h + vérification requise',
        escrowSplitPayment: false,
        level: 1,
        children: [
            {
                name: 'Voitures', slug: 'cars', tier: 'PREMIUM', level: 2,
                // Hérite du parent : MANDATORY, 1.5%, 48h + vérif
            },
            {
                name: 'Motos & Scooters', slug: 'motorcycles', tier: 'PREMIUM', level: 2,
                // Hérite du parent
            },
            {
                name: 'Camions & Bus', slug: 'trucks-buses', tier: 'BUSINESS', level: 2,
                // Hérite du parent
            },
            {
                // Accessoires = faible valeur → OPTIONAL
                name: 'Accessoires Auto/Moto', slug: 'auto-accessories', tier: 'PUBLIC',
                escrowMode: 'OPTIONAL',
                escrowRate: 0.025,
                escrowReleaseDelay: '48h après confirmation', level: 2,
            },
            {
                // Pièces = valeur variable → OPTIONAL
                name: 'Pièces détachées', slug: 'car-parts', tier: 'PUBLIC',
                escrowMode: 'OPTIONAL',
                escrowRate: 0.025,
                escrowReleaseDelay: '48h après confirmation', level: 2,
            },
        ],
    },

    // ── 4. Téléphones & Tablettes ──────────────────────────────
    {
        name: 'Téléphones & Tablettes',
        slug: 'phones-tablets',
        image: 'phones-tablets.png',
        tier: 'PUBLIC',
        baseQuota: 3,
        proQuota: 25,
        unitPrice: 500,
        requiresVerification: true,  // MANDATORY
        // Escrow parent
        escrowMode: 'MANDATORY',
        escrowRate: 0.025,
        escrowReleaseDelay: '48h après confirmation',
        escrowSplitPayment: false,
        level: 1,
        children: [
            { name: 'Smartphones', slug: 'smartphones', tier: 'PUBLIC', level: 2, },
            { name: 'Tablettes', slug: 'tablets', tier: 'PUBLIC', level: 2, },
            {
                // Accessoires = faible valeur → OPTIONAL
                name: 'Accessoires téléphonie', slug: 'phone-accessories', tier: 'PUBLIC',
                escrowMode: 'OPTIONAL', level: 2,
            },
            {
                // Fixes = très faible valeur → OPTIONAL
                name: 'Téléphones fixes', slug: 'landlines', tier: 'PUBLIC',
                escrowMode: 'OPTIONAL', level: 2,
            },
        ],
    },

    // ── 5. Informatique ─────────────────────────
    {
        name: 'Informatique',
        slug: 'informatics',
        image: 'informatics.png',
        tier: 'PUBLIC',
        baseQuota: 3,
        proQuota: 20,
        unitPrice: 500,
        requiresVerification: true,  // MANDATORY
        // Escrow parent
        escrowMode: 'MANDATORY',
        escrowRate: 0.025,
        escrowReleaseDelay: '48h après confirmation',
        escrowSplitPayment: false,
        level: 1,
        children: [
            { name: 'Ordinateurs portables', slug: 'laptops', tier: 'PUBLIC', level: 2 },
            { name: 'Ordinateurs de bureau', slug: 'desktops', tier: 'PUBLIC', level: 2 },
            {
                name: 'Accessoire PC', slug: 'computer-accessories', tier: 'PUBLIC',
                escrowMode: 'OPTIONAL',
                level: 2
            },
            { name: 'Télévisions', slug: 'tvs', tier: 'PUBLIC', level: 2, },
            {
                // Photo = valeur élevée → MANDATORY conservé
                name: 'Appareil photo', slug: 'cameras', tier: 'PREMIUM', level: 2
            },
            {
                name: 'Consoles & Jeux vidéo', slug: 'gaming', tier: 'PUBLIC',
                escrowMode: 'RECOMMENDED',
                level: 2

            },
            {
                name: 'Imprimantes & Scanners', slug: 'printers', tier: 'PUBLIC',
                escrowMode: 'OPTIONAL',
                level: 2,

            },
        ],
    },

    // ── 6. Maison & Électroménager ─────────────────────────────
    {
        name: 'Maison & Électroménager',
        slug: 'home-appliances',
        image: 'home-appliances.png',
        tier: 'PUBLIC',
        baseQuota: 3,
        proQuota: 20,
        unitPrice: 500,
        requiresVerification: false,
        // Escrow parent
        escrowMode: 'OPTIONAL',
        escrowRate: 0.025,
        escrowReleaseDelay: '48h après confirmation',
        escrowSplitPayment: false,
        level: 1,
        children: [
            { name: 'Meubles', slug: 'furniture', tier: 'PUBLIC', level: 2 },
            { name: 'Cuisine & Vaisselle', slug: 'kitchen', tier: 'PUBLIC', level: 2 },
            { name: 'Lave-linge & Réfrigérateurs', slug: 'laundry-fridge', tier: 'PUBLIC', level: 2 },
            { name: 'Climatisation & Ventilation', slug: 'air-conditioning', tier: 'PUBLIC', level: 2 },
            { name: 'Luminaires', slug: 'lighting', tier: 'PUBLIC', level: 2 },
            { name: 'Décoration', slug: 'decoration', tier: 'PUBLIC', level: 2 },
        ],
    },

    // ── 7. Enfants & Bébés ─────────────────────────────────────
    {
        name: 'Enfants & Bébés',
        slug: 'kids-baby',
        image: 'kids-baby.png',
        tier: 'PUBLIC',
        baseQuota: 3,
        proQuota: 20,
        unitPrice: 500,
        requiresVerification: false,
        // Escrow parent
        escrowMode: 'OPTIONAL',
        escrowRate: 0.025,
        escrowReleaseDelay: '48h après confirmation',
        escrowSplitPayment: false,
        level: 1,
        children: [
            { name: 'Vêtements enfants', slug: 'kids-clothing', tier: 'PUBLIC', level: 2 },
            { name: 'Jouets', slug: 'toys', tier: 'PUBLIC', level: 2 },
            { name: 'Puériculture & Equipements', slug: 'baby-care', tier: 'PUBLIC', level: 2 },
            { name: 'Accessoires scolaires', slug: 'school-accessories', tier: 'PUBLIC', level: 2 },
        ],
    },

    // ── 8. Emploi ───────────────────────────────────
    {
        name: 'Emploi',
        slug: 'jobs',
        image: 'jobs.png',
        tier: 'BUSINESS',
        baseQuota: 1,
        proQuota: 20,
        unitPrice: 1000,
        requiresVerification: false,
        escrowMode: 'NONE',
        level: 1,
        children: [
            {
                name: "Offres d'emploi",
                slug: 'job-offers',
                tier: 'BUSINESS',
                escrowMode: 'NONE', level: 2,
            },
            {
                name: "Demandes d'emploi",
                slug: 'job-requests',
                tier: 'PUBLIC',
                escrowMode: 'NONE', level: 2,
            },
            {
                name: "Stages & Formations",
                slug: 'internships',
                tier: 'PUBLIC',
                escrowMode: 'NONE', level: 2,
            },
            { name: "Jobs journaliers", slug: "daily-jobs", level: 2, },
            { name: "Freelance", slug: "freelance", level: 2, }
        ],
    },

    // ── 9. Services ───────────────────────────────────
    {
        name: 'Services',
        slug: 'services',
        image: 'services.png',
        tier: 'PREMIUM',
        baseQuota: 1,
        proQuota: 30,
        unitPrice: 1500,
        hasPortfolio: true,
        hasReviews: true,
        providerLevel: ['Basic', 'Pro', 'Verified'],
        requiresVerification: false,
        escrowMode: 'OPTIONAL',
        level: 1,
        children: [
            // 🔹 SERVICES DIGITAUX
            {
                name: "Développement Web & Mobile",
                slug: "web-mobile-dev",
                tier: "PREMIUM",
                escrowMode: "RECOMMENDED",
                escrowSplitPayment: true,
                level: 2,
            },
            {
                name: "Graphisme & Design",
                slug: "design",
                tier: "PUBLIC",
                escrowMode: "RECOMMENDED",
                level: 2,
            },
            {
                name: "Marketing digital",
                slug: "marketing",
                tier: "PUBLIC",
                escrowMode: "RECOMMENDED",
                level: 2,
            },

            // 🔹 SERVICES LOCAUX (TRÈS CI 🔥)
            {
                name: "Plomberie & Électricité",
                slug: "plumbing-electricity",
                tier: "PUBLIC",
                escrowMode: "OPTIONAL",
                level: 2,
            },
            {
                name: "Ménage & Aide à domicile",
                slug: "cleaning",
                tier: "PUBLIC",
                escrowMode: "OPTIONAL",
                level: 2,
            },
            {
                name: "Gardiennage",
                slug: "security",
                tier: "PUBLIC",
                escrowMode: "OPTIONAL",
                level: 2,
            },

            // 🔹 BTP (TRÈS IMPORTANT 🇨🇮)
            {
                name: "Maçonnerie & Construction",
                slug: "construction",
                tier: "PREMIUM",
                escrowMode: "RECOMMENDED",
                escrowSplitPayment: true,
                level: 2,
            },

            // 🔹 TRANSPORT
            {
                name: "Chauffeur privé",
                slug: "driver",
                tier: "PUBLIC",
                escrowMode: "OPTIONAL",
                level: 2,
            },
            {
                name: "Livraison & Coursier",
                slug: "delivery",
                tier: "PUBLIC",
                escrowMode: "OPTIONAL",
                level: 2,
            },

            // 🔹 ÉVÉNEMENTIEL (TRÈS FORT EN CI 🔥)
            {
                name: "Organisation d'événements",
                slug: "events",
                tier: "PREMIUM",
                escrowMode: "RECOMMENDED",
                level: 2,
            },
            {
                name: "DJ & Animation",
                slug: "dj",
                tier: "PUBLIC",
                escrowMode: "OPTIONAL",
                level: 2,
            },
            {
                name: "Décoration & Location matériel",
                slug: "event-equipment",
                tier: "PREMIUM",
                escrowMode: "RECOMMENDED",
                level: 2,
            },

            // 🔹 AUTRES
            {
                name: "Photographie & Vidéo",
                slug: "photo-video",
                tier: "PUBLIC",
                escrowMode: "RECOMMENDED",
                level: 2,
            },
            {
                name: "Coiffure & Esthétique",
                slug: "beauty",
                tier: "PUBLIC",
                escrowMode: "OPTIONAL",
                level: 2,
            },
            {
                name: "Cuisine & Traiteur",
                slug: "catering",
                tier: "PUBLIC",
                escrowMode: "OPTIONAL",
                level: 2,
            },
        ]
    },

    // ── 10. Matériaux & Industrie ───────────────────────────────
    {
        name: 'Matériaux & Industrie',
        slug: 'industrial',
        image: 'industrial.png',
        tier: 'BUSINESS',
        baseQuota: 0,
        proQuota: 50,
        unitPrice: 2000,
        requiresVerification: true,  // MANDATORY
        // Seuil haut abaissé : dès 200 000 FCFA → MANDATORY pour l'industrie
        escrowMode: 'MANDATORY',
        escrowRate: 0.015,
        escrowReleaseDelay: '48h après confirmation livraison',
        escrowSplitPayment: false,
        escrowHighAmount: 200_000,
        level: 1,
        children: [
            { name: 'Matériaux de construction', slug: 'construction', tier: 'BUSINESS', level: 2, },
            { name: 'Équipements industriels', slug: 'equipment', tier: 'BUSINESS', level: 2, },
            {
                name: 'Machines & Outils', slug: 'tools', tier: 'PREMIUM',
                escrowMode: 'RECOMMENDED', level: 2,
            },
            { name: 'Fournitures agricoles', slug: 'agriculture', tier: 'BUSINESS', level: 2, },
        ],
    },

    // ── 11. Animaux ────────────────────────────────────────────
    {
        name: 'Animaux',
        slug: 'pets',
        image: 'pets.png',
        tier: 'PUBLIC',
        baseQuota: 3,
        proQuota: 20,
        unitPrice: 500,
        requiresVerification: false,
        // Escrow parent
        escrowMode: 'OPTIONAL',
        escrowRate: 0.025,
        escrowReleaseDelay: '48h après confirmation',
        escrowSplitPayment: false,
        level: 1,
        children: [
            { name: 'Chiens & Chats', slug: 'dogs-cats', tier: 'PUBLIC', level: 2 },
            { name: 'Oiseaux & Rongeurs', slug: 'birds-rodents', tier: 'PUBLIC', level: 2 },
            { name: 'Accessoires pour animaux', slug: 'pet-accessories', tier: 'PUBLIC', level: 2 },
            { name: 'Autres animaux', slug: 'other-pets', tier: 'PUBLIC', level: 2 },
        ],
    },

    // ── 12. Loisirs & Divertissement ───────────────────────────
    {
        name: 'Loisirs & Divertissement',
        slug: 'leisure',
        image: 'leisure.png',
        tier: 'PUBLIC',
        baseQuota: 3,
        proQuota: 20,
        unitPrice: 500,
        requiresVerification: false,
        // Escrow parent
        escrowMode: 'OPTIONAL',
        escrowRate: 0.025,
        escrowReleaseDelay: '48h après confirmation',
        escrowSplitPayment: false,
        level: 1,
        children: [
            { name: 'Livres & Magazines', slug: 'books', tier: 'PUBLIC', level: 2 },
            {
                // Instruments = valeur élevée → RECOMMENDED
                name: 'Instruments de musique', slug: 'music', tier: 'PREMIUM',
                escrowMode: 'RECOMMENDED',
                level: 2

            },
            {
                // Billetterie = risque fraude → MANDATORY
                name: 'Billetterie & Événements', slug: 'tickets-events', tier: 'PUBLIC',
                escrowMode: 'MANDATORY',
                escrowRate: 0.025,
                escrowReleaseDelay: "48h après l'événement", level: 2
            },
            {
                // Art = valeur élevée → RECOMMENDED
                name: 'Art & Artisanat', slug: 'art', tier: 'PREMIUM',
                escrowMode: 'RECOMMENDED', level: 2,
            },
            { name: 'Sports & Fitness', slug: 'sports', tier: 'PUBLIC', level: 2, },
        ],
    },

    // ── 13. Alimentation & Nutrition ───────────────────────────
    {
        name: 'Alimentation & Nutrition',
        slug: 'food-and-nutrition',
        image: 'food-and-nutrition.png',
        tier: 'PUBLIC',
        baseQuota: 3,
        proQuota: 30,
        unitPrice: 500,
        requiresVerification: false,
        // Escrow parent
        escrowMode: 'OPTIONAL',
        escrowRate: 0.020,
        escrowReleaseDelay: '48h après confirmation',
        escrowSplitPayment: false,
        level: 1,
        children: [
            {
                // Frais = vente directe en main propre → OPTIONAL conservé
                name: 'Produits frais', slug: 'fresh-products', tier: 'PUBLIC'
            },
            { name: 'Épicerie', slug: 'grocery', tier: 'PUBLIC' },
            { name: 'Boissons', slug: 'drinks', tier: 'PUBLIC' },
            {
                // Compléments = valeur élevée + risque qualité → RECOMMENDED
                name: 'Compléments alimentaires', slug: 'dietary-supplements', tier: 'PREMIUM',
                escrowMode: 'RECOMMENDED',
            },
            { name: 'Produits faits maison', slug: 'homemade-products', tier: 'PUBLIC' },
        ],
    },

    // ── 14. TV & Électronique ─────────────────────────
    {
        name: 'TV & Électronique',
        slug: 'electronics',
        image: 'electronics.png',
        tier: 'PUBLIC',
        baseQuota: 3,
        proQuota: 20,
        unitPrice: 500,
        requiresVerification: true,  // MANDATORY
        // Escrow parent
        escrowMode: 'MANDATORY',
        escrowRate: 0.025,
        escrowReleaseDelay: '48h après confirmation',
        escrowSplitPayment: false,
        level: 1,
        children: [
            { name: 'Ordinateurs portables', slug: 'laptops', tier: 'PUBLIC', level: 2 },
            { name: 'Ordinateurs de bureau', slug: 'desktops', tier: 'PUBLIC', level: 2 },
            {
                name: 'Accessoire PC', slug: 'computer-accessories', tier: 'PUBLIC',
                escrowMode: 'OPTIONAL',
                level: 2
            },
            { name: 'Télévisions', slug: 'tvs', tier: 'PUBLIC', level: 2, },
            {
                // Photo = valeur élevée → MANDATORY conservé
                name: 'Appareil photo', slug: 'cameras', tier: 'PREMIUM', level: 2
            },
            {
                name: 'Consoles & Jeux vidéo', slug: 'gaming', tier: 'PUBLIC',
                escrowMode: 'RECOMMENDED',
                level: 2

            },
            {
                name: 'Imprimantes & Scanners', slug: 'printers', tier: 'PUBLIC',
                escrowMode: 'OPTIONAL',
                level: 2,

            },
        ],
    },
];

const adsPlans = [

    {
        name: "Gratuit",
        slug: "free",
        description: "Plan gratuit pour utilisateurs occasionnels",
        icon: "🟢",

        durations: [0],

        plans: {
            0: {
                price: 0,
                features: {
                    maxAds: 3,
                    maxPhotos: 3,
                    storeEnabled: false,
                    boostPerMonth: 0,
                    prioritySupport: false
                }
            }
        },

        stats: 'BASIC'
    },

    {
        name: "Starter",
        slug: "starter",
        description: "Pour vendeurs réguliers",
        icon: "🟡",

        durations: [1, 3, 6],

        plans: {

            1: {
                price: 5000,
                features: {
                    maxAds: 20,
                    maxPhotos: 5,
                    storeEnabled: true,
                    boostPerMonth: 1,
                    prioritySupport: false
                }
            },

            3: {
                price: 13500,
                features: {
                    maxAds: 30,
                    maxPhotos: 6,
                    storeEnabled: true,
                    boostPerMonth: 2,
                    prioritySupport: false
                }
            },

            6: {
                price: 25500,
                features: {
                    maxAds: 50,
                    maxPhotos: 8,
                    storeEnabled: true,
                    boostPerMonth: 3,
                    prioritySupport: true
                }
            },

            // 12: {
            //     price: 48000,
            //     features: {
            //         maxAds: -1,
            //         maxPhotos: 10,
            //         storeEnabled: true,
            //         boostPerMonth: 5,
            //         prioritySupport: true
            //     }
            // }

        },

        stats: 'INTERMEDIATE',

        isPopular: true
    },

    {
        name: "Business",
        slug: "business",
        description: "Pour vendeurs professionnels",
        icon: "🔵",

        durations: [1, 3, 6],

        plans: {

            1: {
                price: 15000,
                features: {
                    maxAds: 100,
                    maxPhotos: 10,
                    storeEnabled: true,
                    boostPerMonth: 5,
                    prioritySupport: true
                }
            },

            3: {
                price: 40000,
                features: {
                    maxAds: 150,
                    maxPhotos: 12,
                    storeEnabled: true,
                    boostPerMonth: 8,
                    prioritySupport: true
                }
            },

            6: {
                price: 75000,
                features: {
                    maxAds: 250,
                    maxPhotos: 15,
                    storeEnabled: true,
                    boostPerMonth: 12,
                    prioritySupport: true
                }
            },

            // 12: {
            //     price: 140000,
            //     features: {
            //         maxAds: -1,
            //         maxPhotos: 20,
            //         storeEnabled: true,
            //         boostPerMonth: 20,
            //         prioritySupport: true
            //     }
            // }

        },

        stats: 'ADVANCED',
    },

    // {
    //     name: "Enterprise",
    //     slug: "enterprise",
    //     description: "Solution avancée pour grandes entreprises",
    //     icon: "🏢",

    //     durations: [1, 3, 6, 12],

    //     plans: {

    //         1: {
    //             price: 50000,
    //             features: {
    //                 maxAds: -1,
    //                 maxPhotos: 20,
    //                 storeEnabled: true,
    //                 boostPerMonth: 20,
    //                 prioritySupport: true,
    //                 dedicatedManager: true
    //             }
    //         },

    //         3: {
    //             price: 140000,
    //             features: {
    //                 maxAds: -1,
    //                 maxPhotos: 25,
    //                 storeEnabled: true,
    //                 boostPerMonth: 30,
    //                 prioritySupport: true,
    //                 dedicatedManager: true
    //             }
    //         },

    //         6: {
    //             price: 270000,
    //             features: {
    //                 maxAds: -1,
    //                 maxPhotos: 30,
    //                 storeEnabled: true,
    //                 boostPerMonth: 40,
    //                 prioritySupport: true,
    //                 dedicatedManager: true
    //             }
    //         },

    //         12: {
    //             price: 500000,
    //             features: {
    //                 maxAds: -1,
    //                 maxPhotos: 40,
    //                 storeEnabled: true,
    //                 boostPerMonth: 60,
    //                 prioritySupport: true,
    //                 dedicatedManager: true
    //             }
    //         }
    //     },

    //     stats: 'ADVANCED',
    // }
];

const adsPacks = [
    {
        slug: 'photo',
        // icon: '📸',
        name: 'Pack Photo Pro',
        tagline: 'Montrez votre produit sous tous ses angles',
        description: 'Augmentez le nombre de photos de votre annonce pour mieux vendre. Des images HD qui font la différence.',
        features: [
            'Jusqu’à 25 photos HD par annonce',
            'Galerie optimisée pour mobile',
            'Zoom et vue plein écran',
            'Pas de compression visible'
        ],
        price: 750,
        duration: null,
        popular: false,
        // color: '#4299E1'
    },
    {
        slug: 'boost',
        // icon: '🚀',
        name: 'Pack Boost Visibilité',
        tagline: 'Vendez plus vite, touchez plus d\'acheteurs',
        description: 'Placez votre annonce en tête des résultats pendant 7 jours. La solution pour les ventes urgentes ou les produits de valeur.',
        features: [
            'Annonce en "TOP" de sa catégorie (7 jours)',
            'Badge "Annonce Boostée" visible',
            'Jusqu’à 10x plus de vues',
            'Priorité dans les notifications'
        ],
        price: 2000,
        duration: 7,
        popular: true,
        // color: '#ED8936'
    },
    {
        slug: 'extension',
        // icon: '⏳',
        name: 'Pack Extension Durée',
        tagline: 'Gardez votre annonce active plus longtemps',
        description: 'Prolongez automatiquement la durée de vie de votre annonce sans avoir à la republier manuellement.',
        features: [
            '+30 jours supplémentaires',
            'Renouvellement automatique optionnel',
            'Maintient votre historique de vues',
            'Notification avant expiration'
        ],
        price: 1000,
        duration: 30,
        popular: false,
        // color: '#38B2AC'
    },
    {
        slug: 'trust',
        // icon: '🛡️',
        name: 'Pack Confiance Vérifiée',
        tagline: 'Gagnez la confiance des acheteurs',
        description: 'Notre équipe vérifie manuellement votre annonce et votre profil pour offrir une garantie de sérieux aux acheteurs.',
        features: [
            'Vérification manuelle par notre équipe',
            'Badge "Vérifié & Sécurisé"',
            'Certification du vendeur',
            'Support prioritaire en cas de litige'
        ],
        price: 2000,
        duration: 30,
        popular: false,
        // color: '#68D391'
    }
];

module.exports = { adsCategories, adsPlans, adsPacks };