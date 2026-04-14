const CDN_URL = `${process.env.CDN_URL}/market`;

const categories = [
    {
        "image": "electronics.png",
        "name": "Électronique & Informatique",
        "slug": "electronique-informatique",
        "children": [
            {
                "name": "Téléphones & Tablettes",
                "slug": "telephones-tablettes",
                "children": [
                    { "name": "Smartphones", "slug": "smartphones" },
                    { "name": "Téléphones classiques", "slug": "telephones-classiques" },
                    { "name": "Tablettes", "slug": "tablettes" },
                    { "name": "Accessoires téléphones", "slug": "accessoires-telephones" }
                ]
            },
            {
                "name": "Ordinateurs & Accessoires",
                "slug": "ordinateurs-accessoires",
                "children": [
                    { "name": "Ordinateurs portables", "slug": "ordinateurs-portables" },
                    { "name": "Ordinateurs de bureau", "slug": "ordinateurs-de-bureau" },
                    { "name": "Périphériques", "slug": "peripheriques-ordinateurs" }
                ]
            },
            {
                "name": "TV & Son",
                "slug": "tv-son",
                "children": [
                    { "name": "Téléviseurs", "slug": "televiseurs" },
                    { "name": "Home cinéma", "slug": "home-cinema" },
                    { "name": "Enceintes & Haut-parleurs", "slug": "enceintes-haut-parleurs" }
                ]
            }
        ]
    },
    {
        "image": "appliances.png",
        "name": "Électroménager",
        "slug": "electromenager",
        "children": [
            {
                "name": "Gros électroménager",
                "slug": "gros-electromenager",
                "children": [
                    { "name": "Réfrigérateurs & Congélateurs", "slug": "refrigerateurs-congelateurs" },
                    { "name": "Cuisinières & Fours", "slug": "cuisinieres-fours" },
                    { "name": "Lave-linge & Sèche-linge", "slug": "lave-linge-seche-linge" }
                ]
            },
            {
                "name": "Petit électroménager",
                "slug": "petit-electromenager",
                "children": [
                    { "name": "Cuisine", "slug": "electromenager-cuisine" },
                    { "name": "Ménage", "slug": "electromenager-menage" },
                    { "name": "Soin personnel", "slug": "soin-personnel" }
                ]
            }
        ]
    },
    {
        "image": "fashion.png",
        "name": "Mode & Accessoires",
        "slug": "mode-accessoires",
        "children": [
            {
                "name": "Vêtements Femmes",
                "slug": "vetements-femmes",
                "children": [
                    { "name": "Robes & Jupes", "slug": "robes-jupes" },
                    { "name": "Tops & Chemisiers", "slug": "tops-chemisiers" },
                    { "name": "Pagnes & Tenues traditionnelles", "slug": "pagnes-tenues-traditionnelles" }
                ]
            },
            {
                "name": "Vêtements Hommes",
                "slug": "vetements-hommes",
                "children": [
                    { "name": "Chemises & Polos", "slug": "chemises-polos" },
                    { "name": "Pantalons & Shorts", "slug": "pantalons-shorts" },
                    { "name": "Boubou & Tenues traditionnelles", "slug": "boubou-tenues-traditionnelles" }
                ]
            },
            {
                "name": "Chaussures",
                "slug": "chaussures",
                "children": [
                    { "name": "Chaussures Femmes", "slug": "chaussures-femmes" },
                    { "name": "Chaussures Hommes", "slug": "chaussures-hommes" },
                    { "name": "Chaussures Enfants", "slug": "chaussures-enfants" }
                ]
            },
            {
                "name": "Accessoires Mode",
                "slug": "accessoires-mode",
                "children": [
                    { "name": "Sacs & Portefeuilles", "slug": "sacs-portefeuilles" },
                    { "name": "Bijoux & Montres", "slug": "bijoux-montres" },
                    { "name": "Accessoires cheveux", "slug": "accessoires-cheveux" }
                ]
            }
        ]
    },
    {
        "image": "beauty.png",
        "name": "Beauté & Santé",
        "slug": "beaute-sante",
        "children": [
            {
                "name": "Soins de la peau",
                "slug": "soins-peau",
                "children": [
                    { "name": "Crèmes & Lotions", "slug": "cremes-lotions" },
                    { "name": "Produits éclaircissants", "slug": "produits-eclaircissants" },
                    { "name": "Soins corporels", "slug": "soins-corporels" }
                ]
            },
            {
                "name": "Maquillage",
                "slug": "maquillage",
                "children": [
                    { "name": "Teint & Fond de teint", "slug": "teint-fond-teint" },
                    { "name": "Produits pour les lèvres", "slug": "produits-levres" },
                    { "name": "Produits pour les yeux", "slug": "produits-yeux" }
                ]
            },
            {
                "name": "Cheveux",
                "slug": "cheveux",
                "children": [
                    { "name": "Produits capillaires", "slug": "produits-capillaires" },
                    { "name": "Perruques & Extensions", "slug": "perruques-extensions" },
                    { "name": "Accessoires coiffure", "slug": "accessoires-coiffure" }
                ]
            },
            {
                "name": "Parfums & Fragrances",
                "slug": "parfums-fragrances",
                "children": [
                    { "name": "Parfums Hommes", "slug": "parfums-hommes" },
                    { "name": "Parfums Femmes", "slug": "parfums-femmes" },
                    { "name": "Déodorants", "slug": "deodorants" }
                ]
            }
        ]
    },
    {
        "image": "home.png",
        "name": "Maison & Décoration",
        "slug": "maison-decoration",
        "children": [
            {
                "name": "Meubles",
                "slug": "meubles",
                "children": [
                    { "name": "Salon & Salle à manger", "slug": "salon-salle-manger" },
                    { "name": "Chambre à coucher", "slug": "chambre-coucher" },
                    { "name": "Bureau", "slug": "meubles-bureau" }
                ]
            },
            {
                "name": "Décoration intérieure",
                "slug": "decoration-interieure",
                "children": [
                    { "name": "Textiles maison", "slug": "textiles-maison" },
                    { "name": "Décoration murale", "slug": "decoration-murale" },
                    { "name": "Luminaire & Éclairage", "slug": "luminaire-eclairage" }
                ]
            },
            {
                "name": "Cuisine & Art de la table",
                "slug": "cuisine-art-table",
                "children": [
                    { "name": "Ustensiles de cuisine", "slug": "ustensiles-cuisine" },
                    { "name": "Vaisselle & Verrerie", "slug": "vaisselle-verrerie" },
                    { "name": "Électroménager de cuisine", "slug": "electromenager-cuisine" }
                ]
            }
        ]
    },
    {
        "image": "groceries.png",
        "name": "Superette & Alimentation",
        "slug": "superette-alimentation",
        "children": [
            {
                "name": "Produits alimentaires",
                "slug": "produits-alimentaires",
                "children": [
                    { "name": "Épicerie sèche", "slug": "epicerie-seche" },
                    { "name": "Produits frais", "slug": "produits-frais" },
                    { "name": "Boissons", "slug": "boissons" }
                ]
            },
            {
                "name": "Produits locaux",
                "slug": "produits-locaux",
                "children": [
                    { "name": "Attiéké & Produits dérivés", "slug": "attieke-produits-derives" },
                    { "name": "Condiments & Épices", "slug": "condiments-epices" },
                    { "name": "Plats préparés", "slug": "plats-prepares" }
                ]
            }
        ]
    },
    {
        "image": "baby.png",
        "name": "Bébé & Enfant",
        "slug": "bebe-enfant",
        "children": [
            {
                "name": "Puériculture",
                "slug": "puericulture",
                "children": [
                    { "name": "Sièges auto & Poussettes", "slug": "sieges-auto-poussettes" },
                    { "name": "Biberons & Allaitement", "slug": "biberons-allaitement" },
                    { "name": "Hygiène bébé", "slug": "hygiene-bebe" }
                ]
            },
            {
                "name": "Vêtements Bébé",
                "slug": "vetements-bebe",
                "children": [
                    { "name": "Naissance - 24 mois", "slug": "naissance-24-mois" },
                    { "name": "2 ans - 5 ans", "slug": "2-ans-5-ans" },
                    { "name": "Tenues traditionnelles enfants", "slug": "tenues-traditionnelles-enfants" }
                ]
            },
            {
                "name": "Jouets & Jeux",
                "slug": "jouets-jeux",
                "children": [
                    { "name": "Jouets éducatifs", "slug": "jouets-educatifs" },
                    { "name": "Jeux d'extérieur", "slug": "jeux-exterieur" },
                    { "name": "Poupées & Figurines", "slug": "poupees-figurines" }
                ]
            }
        ]
    },
    {
        "image": "sports.png",
        "name": "Sport & Loisirs",
        "slug": "sport-loisirs",
        "children": [
            {
                "name": "Équipement sportif",
                "slug": "equipement-sportif",
                "children": [
                    { "name": "Fitness & Musculation", "slug": "fitness-musculation" },
                    { "name": "Football", "slug": "football" },
                    { "name": "Running", "slug": "running" }
                ]
            },
            {
                "name": "Vêtements de sport",
                "slug": "vetements-sport",
                "children": [
                    { "name": "Tenues de sport Hommes", "slug": "tenues-sport-hommes" },
                    { "name": "Tenues de sport Femmes", "slug": "tenues-sport-femmes" },
                    { "name": "Chaussures de sport", "slug": "chaussures-sport" }
                ]
            }
        ]
    },
    {
        "image": "automotive.png",
        "name": "Automobile & Motos",
        "slug": "automobile-motos",
        "children": [
            {
                "name": "Pièces automobile",
                "slug": "pieces-automobile",
                "children": [
                    { "name": "Pièces moteur", "slug": "pieces-moteur" },
                    { "name": "Freinage & Suspension", "slug": "freinage-suspension" },
                    { "name": "Carrosserie", "slug": "carrosserie" }
                ]
            },
            {
                "name": "Accessoires auto",
                "slug": "accessoires-auto",
                "children": [
                    { "name": "Entretien & Nettoyage", "slug": "entretien-nettoyage-auto" },
                    { "name": "Électronique auto", "slug": "electronique-auto" },
                    { "name": "Sécurité & Protection", "slug": "securite-protection-auto" }
                ]
            },
            {
                "name": "Motos & Scooters",
                "slug": "motos-scooters",
                "children": [
                    { "name": "Pièces motos", "slug": "pieces-motos" },
                    { "name": "Accessoires motos", "slug": "accessoires-motos" },
                    { "name": "Équipement motard", "slug": "equipement-motard" }
                ]
            }
        ]
    },
    {
        "image": "services.png",
        "name": "Services & Autres",
        "slug": "services-autres",
        "children": [
            {
                "name": "Services numériques",
                "slug": "services-numeriques",
                "children": [
                    { "name": "Cartes de recharge", "slug": "cartes-recharge" },
                    { "name": "Paiement de factures", "slug": "paiement-factures" },
                    { "name": "Services bancaires", "slug": "services-bancaires" }
                ]
            },
            {
                "name": "Cadeaux & Occasions",
                "slug": "cadeaux-occasions",
                "children": [
                    { "name": "Cadeaux personnalisés", "slug": "cadeaux-personnalises" },
                    { "name": "Fleurs & Bouquets", "slug": "fleurs-bouquets" },
                    { "name": "Cadeaux traditionnels", "slug": "cadeaux-traditionnels" }
                ]
            }
        ]
    }
];

const mockData = [
    {
        id: "listing_101",
        title: "Samsung Galaxy S22 Ultra",
        description:
            "Samsung Galaxy S22 Ultra neuf, 256Go, livré avec chargeur et garantie. Très bon état, jamais réparé.",
        price: 520000,
        currency: "XOF",
        slug: "telephones",
        location: { city: "Abidjan", district: "Plateau" },
        images: [
            `${CDN_URL}/images/posts/1/1.png`,
            `${CDN_URL}/images/posts/1/2.png`,
            `${CDN_URL}/images/posts/1/3.png`,
        ],
        createdAt: "Il y a 1 jour",
        isBoosted: true,
        payment: {
            adscityPay: true,
            escrow: true,
            delivery: true
        },
        seller: {
            name: "Tech Zone CI",
            verified: true,
            phone: "+225 07 00 00 00 00",
            avatar: `${CDN_URL}/images/shops/1/avatar.png`
        }
    },
    {
        id: "listing_102",
        title: "Ordinateur portable HP Core i5",
        price: 350000,
        currency: "XOF",
        slug: "informatique-electronique",
        location: { city: "Yopougon", district: "Toits-Rouges" },
        images: [
            `${CDN_URL}/images/posts/2/1.png`,
            `${CDN_URL}/images/posts/2/2.png`,
            `${CDN_URL}/images/posts/2/3.png`,
        ],
        createdAt: "Il y a 3 jours",
        isBoosted: false,
        seller: { name: "PC Market Abidjan", verified: false }
    },
    {
        id: "listing_103",
        title: "Téléviseur Smart TV LG 55\"",
        price: 480000,
        currency: "XOF",
        slug: "tv-audio-video",
        location: { city: "Bouaké", district: "Centre" },
        images: [
            `${CDN_URL}/images/posts/3/1.png`,
            `${CDN_URL}/images/posts/3/2.png`,
            `${CDN_URL}/images/posts/3/3.png`,
        ],
        createdAt: "Il y a 5 jours",
        isBoosted: false,
        seller: { name: "Maison Confort", verified: true }
    },
    {
        id: "listing_104",
        title: "Chaussures homme cuir italien",
        price: 45000,
        currency: "XOF",
        slug: "mode-accessoires",
        location: { city: "Abobo", district: "Sogefiha" },
        images: [
            `${CDN_URL}/images/posts/4/1.png`,
            `${CDN_URL}/images/posts/4/2.png`,
            `${CDN_URL}/images/posts/4/3.png`,
        ],
        createdAt: "Il y a 2 jours",
        isBoosted: true,
        seller: { name: "Style Urbain CI", verified: false }
    },
    {
        id: "listing_105",
        title: "Réfrigérateur double portes",
        price: 390000,
        currency: "XOF",
        slug: "maison-ameublement",
        location: { city: "San-Pédro", district: "Port" },
        images: [
            `${CDN_URL}/images/posts/5/1.png`,
            `${CDN_URL}/images/posts/5/2.png`,
            `${CDN_URL}/images/posts/5/3.png`,
        ],
        createdAt: "Il y a 1 semaine",
        isBoosted: false,
        seller: { name: "Electro Plus", verified: true }
    },
    {
        id: "listing_106",
        title: "Sac à main femme tendance",
        price: 30000,
        currency: "XOF",
        slug: "mode-accessoires",
        location: { city: "Daloa", district: "Commerce" },
        images: [
            `${CDN_URL}/images/posts/6/1.png`,
            `${CDN_URL}/images/posts/6/2.png`,
            `${CDN_URL}/images/posts/6/3.png`,
        ],
        createdAt: "Il y a 4 jours",
        isBoosted: false,
        seller: { name: "Chic & Mode", verified: false }
    },
    {
        id: "listing_101",
        title: "Samsung Galaxy S22 Ultra",
        description:
            "Samsung Galaxy S22 Ultra neuf, 256Go, livré avec chargeur et garantie. Très bon état, jamais réparé.",
        price: 520000,
        currency: "XOF",
        slug: "telephones",
        location: { city: "Abidjan", district: "Plateau" },
        images: [
            `${CDN_URL}/images/posts/1/1.png`,
            `${CDN_URL}/images/posts/1/2.png`,
            `${CDN_URL}/images/posts/1/3.png`,
        ],
        createdAt: "Il y a 1 jour",
        isBoosted: true,
        payment: {
            adscityPay: true,
            escrow: true,
            delivery: true
        },
        seller: {
            name: "Tech Zone CI",
            verified: true,
            phone: "+225 07 00 00 00 00"
        }
    },
    {
        id: "listing_102",
        title: "Ordinateur portable HP Core i5",
        price: 350000,
        currency: "XOF",
        slug: "informatique-electronique",
        location: { city: "Yopougon", district: "Toits-Rouges" },
        images: [
            `${CDN_URL}/images/posts/2/1.png`,
            `${CDN_URL}/images/posts/2/2.png`,
            `${CDN_URL}/images/posts/2/3.png`,
        ],
        createdAt: "Il y a 3 jours",
        isBoosted: false,
        seller: { name: "PC Market Abidjan", verified: false }
    },
    {
        id: "listing_103",
        title: "Téléviseur Smart TV LG 55\"",
        price: 480000,
        currency: "XOF",
        slug: "tv-audio-video",
        location: { city: "Bouaké", district: "Centre" },
        images: [
            `${CDN_URL}/images/posts/3/1.png`,
            `${CDN_URL}/images/posts/3/2.png`,
            `${CDN_URL}/images/posts/3/3.png`,
        ],
        createdAt: "Il y a 5 jours",
        isBoosted: false,
        seller: { name: "Maison Confort", verified: true }
    },
    {
        id: "listing_104",
        title: "Chaussures homme cuir italien",
        price: 45000,
        currency: "XOF",
        slug: "mode-accessoires",
        location: { city: "Abobo", district: "Sogefiha" },
        images: [
            `${CDN_URL}/images/posts/4/1.png`,
            `${CDN_URL}/images/posts/4/2.png`,
            `${CDN_URL}/images/posts/4/3.png`,
        ],
        createdAt: "Il y a 2 jours",
        isBoosted: true,
        seller: { name: "Style Urbain CI", verified: false }
    },
    {
        id: "listing_105",
        title: "Réfrigérateur double portes",
        price: 390000,
        currency: "XOF",
        slug: "maison-ameublement",
        location: { city: "San-Pédro", district: "Port" },
        images: [
            `${CDN_URL}/images/posts/5/1.png`,
            `${CDN_URL}/images/posts/5/2.png`,
            `${CDN_URL}/images/posts/5/3.png`,
        ],
        createdAt: "Il y a 1 semaine",
        isBoosted: false,
        seller: { name: "Electro Plus", verified: true }
    },
    {
        id: "listing_106",
        title: "Sac à main femme tendance",
        price: 30000,
        currency: "XOF",
        slug: "mode-accessoires",
        location: { city: "Daloa", district: "Commerce" },
        images: [
            `${CDN_URL}/images/posts/6/1.png`,
            `${CDN_URL}/images/posts/6/2.png`,
            `${CDN_URL}/images/posts/6/3.png`,
        ],
        createdAt: "Il y a 4 jours",
        isBoosted: false,
        seller: { name: "Chic & Mode", verified: false }
    },
    {
        id: "listing_101",
        title: "Samsung Galaxy S22 Ultra",
        description:
            "Samsung Galaxy S22 Ultra neuf, 256Go, livré avec chargeur et garantie. Très bon état, jamais réparé.",
        price: 520000,
        currency: "XOF",
        slug: "telephones",
        location: { city: "Abidjan", district: "Plateau" },
        images: [
            `${CDN_URL}/images/posts/1/1.png`,
            `${CDN_URL}/images/posts/1/2.png`,
            `${CDN_URL}/images/posts/1/3.png`,
        ],
        createdAt: "Il y a 1 jour",
        isBoosted: true,
        payment: {
            adscityPay: true,
            escrow: true,
            delivery: true
        },
        seller: {
            name: "Tech Zone CI",
            verified: true,
            phone: "+225 07 00 00 00 00"
        }
    },
    {
        id: "listing_102",
        title: "Ordinateur portable HP Core i5",
        price: 350000,
        currency: "XOF",
        slug: "informatique-electronique",
        location: { city: "Yopougon", district: "Toits-Rouges" },
        images: [
            `${CDN_URL}/images/posts/2/1.png`,
            `${CDN_URL}/images/posts/2/2.png`,
            `${CDN_URL}/images/posts/2/3.png`,
        ],
        createdAt: "Il y a 3 jours",
        isBoosted: false,
        seller: { name: "PC Market Abidjan", verified: false }
    },
    {
        id: "listing_103",
        title: "Téléviseur Smart TV LG 55\"",
        price: 480000,
        currency: "XOF",
        slug: "tv-audio-video",
        location: { city: "Bouaké", district: "Centre" },
        images: [
            `${CDN_URL}/images/posts/3/1.png`,
            `${CDN_URL}/images/posts/3/2.png`,
            `${CDN_URL}/images/posts/3/3.png`,
        ],
        createdAt: "Il y a 5 jours",
        isBoosted: false,
        seller: { name: "Maison Confort", verified: true }
    },
    {
        id: "listing_104",
        title: "Chaussures homme cuir italien",
        price: 45000,
        currency: "XOF",
        slug: "mode-accessoires",
        location: { city: "Abobo", district: "Sogefiha" },
        images: [
            `${CDN_URL}/images/posts/4/1.png`,
            `${CDN_URL}/images/posts/4/2.png`,
            `${CDN_URL}/images/posts/4/3.png`,
        ],
        createdAt: "Il y a 2 jours",
        isBoosted: true,
        seller: { name: "Style Urbain CI", verified: false }
    },
    {
        id: "listing_105",
        title: "Réfrigérateur double portes",
        price: 390000,
        currency: "XOF",
        slug: "maison-ameublement",
        location: { city: "San-Pédro", district: "Port" },
        images: [
            `${CDN_URL}/images/posts/5/1.png`,
            `${CDN_URL}/images/posts/5/2.png`,
            `${CDN_URL}/images/posts/5/3.png`,
        ],
        createdAt: "Il y a 1 semaine",
        isBoosted: false,
        seller: { name: "Electro Plus", verified: true }
    },
    {
        id: "listing_106",
        title: "Sac à main femme tendance",
        price: 30000,
        currency: "XOF",
        slug: "mode-accessoires",
        location: { city: "Daloa", district: "Commerce" },
        images: [
            `${CDN_URL}/images/posts/6/1.png`,
            `${CDN_URL}/images/posts/6/2.png`,
            `${CDN_URL}/images/posts/6/3.png`,
        ],
        createdAt: "Il y a 4 jours",
        isBoosted: false,
        seller: { name: "Chic & Mode", verified: false }
    },
    {
        id: "listing_101",
        title: "Samsung Galaxy S22 Ultra",
        description:
            "Samsung Galaxy S22 Ultra neuf, 256Go, livré avec chargeur et garantie. Très bon état, jamais réparé.",
        price: 520000,
        currency: "XOF",
        slug: "telephones",
        location: { city: "Abidjan", district: "Plateau" },
        images: [
            `${CDN_URL}/images/posts/1/1.png`,
            `${CDN_URL}/images/posts/1/2.png`,
            `${CDN_URL}/images/posts/1/3.png`,
        ],
        createdAt: "Il y a 1 jour",
        isBoosted: true,
        payment: {
            adscityPay: true,
            escrow: true,
            delivery: true
        },
        seller: {
            name: "Tech Zone CI",
            verified: true,
            phone: "+225 07 00 00 00 00"
        }
    },
    {
        id: "listing_102",
        title: "Ordinateur portable HP Core i5",
        price: 350000,
        currency: "XOF",
        slug: "informatique-electronique",
        location: { city: "Yopougon", district: "Toits-Rouges" },
        images: [
            `${CDN_URL}/images/posts/2/1.png`,
            `${CDN_URL}/images/posts/2/2.png`,
            `${CDN_URL}/images/posts/2/3.png`,
        ],
        createdAt: "Il y a 3 jours",
        isBoosted: false,
        seller: { name: "PC Market Abidjan", verified: false }
    },
    {
        id: "listing_103",
        title: "Téléviseur Smart TV LG 55\"",
        price: 480000,
        currency: "XOF",
        slug: "tv-audio-video",
        location: { city: "Bouaké", district: "Centre" },
        images: [
            `${CDN_URL}/images/posts/3/1.png`,
            `${CDN_URL}/images/posts/3/2.png`,
            `${CDN_URL}/images/posts/3/3.png`,
        ],
        createdAt: "Il y a 5 jours",
        isBoosted: false,
        seller: { name: "Maison Confort", verified: true }
    },
    {
        id: "listing_104",
        title: "Chaussures homme cuir italien",
        price: 45000,
        currency: "XOF",
        slug: "mode-accessoires",
        location: { city: "Abobo", district: "Sogefiha" },
        images: [
            `${CDN_URL}/images/posts/4/1.png`,
            `${CDN_URL}/images/posts/4/2.png`,
            `${CDN_URL}/images/posts/4/3.png`,
        ],
        createdAt: "Il y a 2 jours",
        isBoosted: true,
        seller: { name: "Style Urbain CI", verified: false }
    },
    {
        id: "listing_105",
        title: "Réfrigérateur double portes",
        price: 390000,
        currency: "XOF",
        slug: "maison-ameublement",
        location: { city: "San-Pédro", district: "Port" },
        images: [
            `${CDN_URL}/images/posts/5/1.png`,
            `${CDN_URL}/images/posts/5/2.png`,
            `${CDN_URL}/images/posts/5/3.png`,
        ],
        createdAt: "Il y a 1 semaine",
        isBoosted: false,
        seller: { name: "Electro Plus", verified: true }
    },
    {
        id: "listing_106",
        title: "Sac à main femme tendance",
        price: 30000,
        currency: "XOF",
        slug: "mode-accessoires",
        location: { city: "Daloa", district: "Commerce" },
        images: [
            `${CDN_URL}/images/posts/6/1.png`,
            `${CDN_URL}/images/posts/6/2.png`,
            `${CDN_URL}/images/posts/6/3.png`,
        ],
        createdAt: "Il y a 4 jours",
        isBoosted: false,
        seller: { name: "Chic & Mode", verified: false }
    }
]

module.exports = { categories, mockData };
