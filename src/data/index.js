const { prisma } = require("../config/database");
const { ROLES } = require("../utils/roles");

async function getTopicId(slug) {
    const topic = await prisma.helpTopic.findFirst({
        where: { slug }
    })
    return topic?.id
}

const admins = [
    {
        email: 'superadmin@adscity.net',
        password: "MySuperAdminPassword123@!",
        firstName: 'Super',
        lastName: 'Admin',
        phone: '+2250700000000',
        role: ROLES.SUPER_ADMIN,
        moderationRole: null,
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
        role: ROLES.ADMIN,
        moderationRole: 'MODERATION_MANAGER',
        emailVerified: true,
        phoneVerified: true,
        isActive: true
    },
    {
        email: 'ads.moderator@adscity.net',
        password: "MyModeratorPassword123@!",
        firstName: 'Annonces',
        lastName: 'Moderator',
        phone: '+2250700000002',
        role: ROLES.AD_MODERATOR, // Spécialiste annonces
        moderationRole: null, // Le rôle principal suffit
        emailVerified: true,
        phoneVerified: true,
        isActive: true
    },
    {
        email: 'users.moderator@adscity.net',
        password: "MyModeratorPassword123@!",
        firstName: 'Utilisateurs',
        lastName: 'Moderator',
        phone: '+2250700000003',
        role: ROLES.USER_MODERATOR, // Spécialiste utilisateurs
        moderationRole: null,
        emailVerified: true,
        phoneVerified: true,
        isActive: true
    },
    {
        email: 'support@adscity.net',
        password: "MySupportPassword123@!",
        firstName: 'Support',
        lastName: 'Agent',
        phone: '+2250700000004',
        role: ROLES.SUPPORT_AGENT,
        moderationRole: null,
        emailVerified: true,
        phoneVerified: true,
        isActive: true
    },
    {
        email: 'user@adscity.net',
        password: "MyUserPassword123@!",
        firstName: 'Platform',
        lastName: 'User',
        phone: '+2250700000005',
        role: ROLES.USER,
        moderationRole: null,
        emailVerified: true,
        phoneVerified: true,
        isActive: true
    },
    {
        email: 'test-user@adscity.net',
        password: "MyUserPassword123@!",
        firstName: 'Test',
        lastName: 'User',
        phone: '+2250700000006',
        role: ROLES.USER,
        moderationRole: null,
        emailVerified: true,
        phoneVerified: true,
        isActive: true
    },
    {
        email: 'other-user@adscity.net',
        password: "MyUserPassword123@!",
        firstName: 'Other',
        lastName: 'User',
        phone: '+2250700000006',
        role: ROLES.USER,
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

module.exports = { admins, articles, sections, topics }