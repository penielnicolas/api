const { prisma } = require("../config/database");

const getTopicId = async (slug) => {
    const topic = await prisma.helpTopic.findFirst({
        where: { slug }
    })
    return topic?.id
}

const categories = [
    {
        name: 'Mode & Beauté', slug: 'fashion-and-beauty', image: "fashion-and-beauty.png", children: [
            { name: 'Vêtements homme', slug: 'men-clothing' },
            { name: 'Vêtements femme', slug: 'women-clothing' },
            { name: 'Chaussures homme', slug: 'men-shoes' },
            { name: 'Chaussures femme', slug: 'women-shoes' },
            { name: 'Sacs & Accessoires', slug: 'bags-accessories' },
            { name: 'Montres & Bijoux', slug: 'watches-jewelry' },
            { name: 'Cosmétique & Parfums', slug: 'cosmetics-perfumes' }
        ]
    },
    {
        name: 'Immobilier', slug: 'real-estate', image: "real-estate.png", children: [
            { name: 'Vente Maisons', slug: 'house-sale' },
            { name: 'Location Maisons', slug: 'house-rent' },
            { name: 'Location Meublés', slug: 'furnished-rent' },
            { name: 'Appartements', slug: 'apartments' },
            { name: 'Terrains', slug: 'land' },
            { name: 'Bureaux & Commerces', slug: 'office-business' },
            { name: 'Colocation', slug: 'shared-rent' }
        ]
    },
    {
        name: 'Véhicules', slug: 'vehicles', image: "vehicles.png", children: [
            { name: 'Voitures', slug: 'cars' },
            { name: 'Motos & Scooters', slug: 'motorcycles' },
            { name: 'Camions & Bus', slug: 'trucks-buses' },
            { name: 'Accessoires Auto/Moto', slug: 'auto-accessories' },
            { name: 'Pièces détachées', slug: 'car-parts' }
        ]
    },
    {
        name: 'Téléphones & Tablettes', slug: 'phones-tablets', image: "phones-tablets.png", children: [
            { name: 'Smartphones', slug: 'smartphones' },
            { name: 'Tablettes', slug: 'tablets' },
            { name: 'Accessoires téléphonie', slug: 'phone-accessories' },
            { name: 'Téléphones fixes', slug: 'landlines' }
        ]
    },
    {
        name: 'Informatique & Électronique', slug: 'electronics', image: "electronics.png", children: [
            { name: 'Ordinateurs portables', slug: 'laptops' },
            { name: 'Ordinateurs de bureau', slug: 'desktops' },
            { name: 'Accessoire PC', slug: 'computer-accessories' },
            { name: 'Télévisions', slug: 'tvs' },
            { name: 'Appareil photo', slug: 'cameras' },
            { name: 'Consoles & Jeux vidéo', slug: 'gaming' },
            { name: 'Imprimantes & Scanners', slug: 'printers' }
        ]
    },
    {
        name: 'Maison & Électroménager', slug: 'home-appliances', image: "home-appliances.png", children: [
            { name: 'Meubles', slug: 'furniture' },
            { name: 'Cuisine & Vaisselle', slug: 'kitchen' },
            { name: 'Lave-linge & Réfrigérateurs', slug: 'laundry-fridge' },
            { name: 'Climatisation & Ventilation', slug: 'air-conditioning' },
            { name: 'Luminaires', slug: 'lighting' },
            { name: 'Décoration', slug: 'decoration' },
        ]
    },
    {
        name: 'Enfants & Bébés', slug: 'kids-baby', image: "kids-baby.png", children: [
            { name: 'Vêtements enfants', slug: 'kids-clothing', image: 'kids-clothing.png' },
            { name: 'Jouets', slug: 'toys', image: 'toys.png' },
            { name: 'Puériculture & Equipements', slug: 'baby-care', image: 'baby-care.png' },
            { name: 'Accessoires scolaires', slug: 'school-accessories', image: 'school-accessories.png' }
        ]
    },
    {
        name: 'Emploi & Services', slug: 'jobs-services', image: "jobs-services.png", children: [
            { name: "Offres d'emploi", slug: 'job-offers' },
            { name: "Demandes d'emploi", slug: 'job-requests' },
            { name: "Cours particuliers", slug: 'private-lessons' },
            { name: "Services à domicile", slug: 'home-services' },
            { name: "Transport & Déménagement", slug: 'moving' },
            { name: "Réparation & Bricolage", slug: 'repair' },
            { name: "Beauté & Bien-être", slug: 'beauty' },
        ]
    },
    {
        name: 'Matériaux & Industrie', slug: 'industrial', image: "industrial.png", children: [
            { name: 'Matériaux de construction', slug: 'construction' },
            { name: 'Équipements industriels', slug: 'equipment' },
            { name: 'Machines & Outils', slug: 'tools' },
            { name: 'Fournitures agricoles', slug: 'agriculture' }
        ]
    },
    {
        name: 'Animaux', slug: 'pets', image: "pets.png", children: [
            { name: 'Chiens & Chats', slug: 'dogs-cats' },
            { name: 'Oiseaux & Rongeurs', slug: 'birds-rodents' },
            { name: 'Accessoires pour animaux', slug: 'pet-accessories' },
            { name: 'Autres animaux', slug: 'other-pets' }
        ]
    },
    {
        name: 'Loisirs & Divertissement', slug: 'leisure', image: "leisure.png", children: [
            { name: 'Livres & Magazines', slug: 'books' },
            { name: 'Instruments de musique', slug: 'music' },
            { name: 'Billetterie & Événements', slug: 'tickets-events' },
            { name: 'Art & Artisanat', slug: 'art' },
            { name: 'Sports & Fitness', slug: 'sports' }
        ]
    },
    {
        name: 'Alimentation & Nutrition', slug: 'food-and-nutrition', image: "food-and-nutrition.png", children: [
            { name: 'Produits frais', slug: 'fresh-products' },
            { name: 'Épicerie', slug: 'grocery' },
            { name: 'Boissons', slug: 'drinks' },
            { name: 'Compléments alimentaires', slug: 'dietary-supplements' },
            { name: 'Produits faits maison', slug: 'homemade-products' }
        ]
    }
];

const admins = [
    {
        email: 'superadmin@adscity.net',
        password: "MySuperAdminPassword123@!",
        firstName: 'Super',
        lastName: 'Admin',
        phone: '+2250700000000',
        role: 'SUPER_ADMIN',
        moderationRole: 'MODERATION_MANAGER',
        emailVerified: true,
        phoneVerified: true,
        isActive: true
    },
    {
        email: 'admin@adscity.net',
        password: "MyAdminPassword123@!",
        firstName: 'System',
        lastName: 'Admin',
        phone: '+2250700000001',
        role: 'ADMIN',
        moderationRole: 'MODERATION_MANAGER',
        emailVerified: true,
        phoneVerified: true,
        isActive: true
    },
    {
        email: 'moderator@adscity.net',
        password: "MyModeratorPassword123@!",
        firstName: 'Content',
        lastName: 'Moderator',
        phone: '+2250700000002',
        role: 'MODERATOR',
        moderationRole: 'AD_MODERATOR',
        emailVerified: true,
        phoneVerified: true,
        isActive: true
    },
    {
        email: 'user@adscity.net',
        password: "MyUserPassword123@!",
        firstName: 'Platform',
        lastName: 'User',
        phone: '+2250700000003',
        role: 'USER',
        moderationRole: null,
        emailVerified: true,
        phoneVerified: true,
        isActive: true
    }
];

const sections = [
    {
        id: 'account',
        slug: 'account',
        name: 'AdsCity Account',
        description: 'Gestion de compte, sécurité et paramètres',
        icon: '👤',
        sortOrder: 1
    },
    {
        id: 'ads',
        slug: 'ads',
        name: 'AdsCity Ads',
        description: 'Publicités, annonces et campagnes',
        icon: '📢',
        sortOrder: 2
    },
    {
        id: 'beauty',
        slug: 'beauty',
        name: 'AdsCity Beauty',
        description: 'Services beauté, coiffure et bien-être',
        icon: '💄',
        sortOrder: 3
    },
    {
        id: 'chat',
        slug: 'chat',
        name: 'AdsCity Chat',
        description: 'Messagerie, discussions et communication',
        icon: '💬',
        sortOrder: 4
    },
    {
        id: 'jobs',
        slug: 'jobs',
        name: 'AdsCity Jobs',
        description: 'Emplois, recrutement et carrières',
        icon: '💼',
        sortOrder: 5
    },
    {
        id: 'logis',
        slug: 'logis',
        name: 'AdsCity Logis',
        description: 'Logement, immobilier et location',
        icon: '🏠',
        sortOrder: 6
    },
    {
        id: 'market',
        slug: 'market',
        name: 'AdsCity Market',
        description: 'Marché, commerce et petites annonces',
        icon: '🛒',
        sortOrder: 7
    },
    {
        id: 'pharma',
        slug: 'pharma',
        name: 'AdsCity Pharma',
        description: 'Santé, pharmacie et bien-être médical',
        icon: '💊',
        sortOrder: 8
    }
];

const topics = [
    // Account topics
    { slug: 'securite-compte', title: 'Sécurité du compte', sectionId: 'account', sortOrder: 1 },
    { slug: 'profil-parametres', title: 'Profil & Paramètres', sectionId: 'account', sortOrder: 2 },
    { slug: 'confidentialite', title: 'Confidentialité', sectionId: 'account', sortOrder: 3 },

    // Ads topics
    { slug: 'creation-annonces', title: 'Création d\'annonces', sectionId: 'ads', sortOrder: 1 },
    { slug: 'gestion-campagnes', title: 'Gestion de campagnes', sectionId: 'ads', sortOrder: 2 },
    { slug: 'paiements-facturation', title: 'Paiements & Facturation', sectionId: 'ads', sortOrder: 3 },

    // Beauty topics
    { slug: 'rendez-vous', title: 'Prise de rendez-vous', sectionId: 'beauty', sortOrder: 1 },
    { slug: 'prestations', title: 'Prestations de beauté', sectionId: 'beauty', sortOrder: 2 },

    // Ajouter d'autres topics selon vos besoins...
];

const articles = [
    // Articles pour Account
    {
        slug: 'changer-mot-de-passe',
        title: 'Comment changer votre mot de passe',
        content: `# Changer votre mot de passe

Pour modifier votre mot de passe AdsCity :

1. Allez dans **Paramètres du compte**
2. Cliquez sur **Sécurité**
3. Sélectionnez **Changer le mot de passe**
4. Entrez votre ancien mot de passe
5. Saisissez votre nouveau mot de passe
6. Confirmez le nouveau mot de passe
7. Cliquez sur **Enregistrer**

**Conseil de sécurité** : Utilisez un mot de passe fort avec des lettres, chiffres et caractères spéciaux.`,
        excerpt: 'Guide étape par étape pour modifier votre mot de passe AdsCity',
        category: 'Sécurité',
        sectionId: 'account',
        // topicId: await getTopicId('securite-compte')
    },
    {
        slug: 'activer-2fa',
        title: 'Activer l\'authentification à deux facteurs',
        content: `# Authentification à deux facteurs (2FA)

L'authentification à deux facteurs ajoute une couche de sécurité supplémentaire à votre compte.

## Étapes d'activation :

1. Téléchargez une application d'authentification (Google Authenticator, Authy)
2. Dans vos paramètres de sécurité, cliquez sur "Activer la 2FA"
3. Scannez le code QR avec votre application
4. Entrez le code de vérification
5. Sauvegardez vos codes de récupération

## En cas de problème :
- Utilisez vos codes de récupération
- Contactez le support si vous perdez l'accès`,
        excerpt: 'Sécurisez votre compte avec l\'authentification à deux facteurs',
        category: 'Sécurité',
        sectionId: 'account',
        // topicId: await getTopicId('securite-compte')
    },

    // Articles pour Ads
    {
        slug: 'creer-premiere-annonce',
        title: 'Créer votre première annonce',
        content: `# Création d'une annonce

Suivez ces étapes pour créer une annonce efficace :

## 1. Informations de base
- Titre accrocheur
- Description détaillée
- Catégorie appropriée

## 2. Médias
- Photos de qualité
- Vidéo optionnelle

## 3. Paramètres
- Public cible
- Budget quotidien
- Durée de la campagne

## Conseils :
- Utilisez des mots-clés pertinents
- Testez différents formats
- Analysez les performances`,
        excerpt: 'Guide complet pour créer votre première annonce publicitaire',
        category: 'Débutant',
        sectionId: 'ads',
        // topicId: await getTopicId('creation-annonces')
    }
];

module.exports = { admins, articles, categories, sections, topics }