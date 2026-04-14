// utils/roles.js - Version unifiée et simplifiée
const ROLES = {
    // Rôles principaux
    USER: 'USER',                    // Utilisateur normal
    ADMIN: 'ADMIN',                  // Administrateur
    SUPER_ADMIN: 'SUPER_ADMIN',      // Super administrateur

    // Rôles de spécialisation (optionnels)
    AD_MODERATOR: 'AD_MODERATOR',    // Spécialiste annonces
    USER_MODERATOR: 'USER_MODERATOR',// Spécialiste utilisateurs
    CONTENT_MODERATOR: 'CONTENT_MODERATOR', // Spécialiste contenu
    SUPPORT_AGENT: 'SUPPORT_AGENT',  // Agent support
    SUPPORT_MANAGER: 'SUPPORT_MANAGER' // Manager support
};

const PERMISSIONS = {
    // Support
    VIEW_SUPPORT: 'view_support',
    CREATE_ARTICLE: 'create_article',
    EDIT_ARTICLE: 'edit_article',
    DELETE_ARTICLE: 'delete_article',
    PUBLISH_ARTICLE: 'publish_article',

    // Modération des annonces
    VIEW_ADS: 'view_ads',
    APPROVE_ADS: 'approve_ads',
    REJECT_ADS: 'reject_ads',
    EDIT_ADS: 'edit_ads',
    DELETE_ADS: 'delete_ads',

    // Modération des utilisateurs
    VIEW_USERS: 'view_users',
    SUSPEND_USERS: 'suspend_users',
    BAN_USERS: 'ban_users',
    EDIT_USER_PERMISSIONS: 'edit_user_permissions',

    // Modération du contenu
    REVIEW_ARTICLES: 'review_articles',
    REVIEW_FEEDBACK: 'review_feedback',
    MANAGE_CATEGORIES: 'manage_categories',

    // Statistiques et système
    VIEW_STATS: 'view_stats',
    EXPORT_DATA: 'export_data',

    // Système (admin seulement)
    MANAGE_SYSTEM: 'manage_system',
    MANAGE_ROLES: 'manage_roles',
    VIEW_AUDIT_LOGS: 'view_audit_logs'
};

const ROLE_PERMISSIONS = {
    // SUPER_ADMIN a tout
    [ROLES.SUPER_ADMIN]: Object.values(PERMISSIONS),

    // ADMIN a presque tout
    [ROLES.ADMIN]: Object.values(PERMISSIONS).filter(p => !p.includes('manage_system')),

    // MODERATOR général (permissions de base)
    [ROLES.MODERATOR]: [
        PERMISSIONS.VIEW_ADS,
        PERMISSIONS.APPROVE_ADS,
        PERMISSIONS.REJECT_ADS,
        PERMISSIONS.VIEW_USERS,
        PERMISSIONS.SUSPEND_USERS,
        PERMISSIONS.VIEW_SUPPORT,
        PERMISSIONS.EDIT_ARTICLE
    ],

    // Rôles spécialisés
    [ROLES.AD_MODERATOR]: [
        PERMISSIONS.VIEW_ADS,
        PERMISSIONS.APPROVE_ADS,
        PERMISSIONS.REJECT_ADS,
        PERMISSIONS.EDIT_ADS
    ],

    [ROLES.USER_MODERATOR]: [
        PERMISSIONS.VIEW_USERS,
        PERMISSIONS.SUSPEND_USERS,
        PERMISSIONS.BAN_USERS
    ],

    [ROLES.CONTENT_MODERATOR]: [
        PERMISSIONS.VIEW_SUPPORT,
        PERMISSIONS.REVIEW_ARTICLES,
        PERMISSIONS.REVIEW_FEEDBACK,
        PERMISSIONS.EDIT_ARTICLE
    ],

    [ROLES.SUPPORT_AGENT]: [
        PERMISSIONS.VIEW_SUPPORT,
        PERMISSIONS.CREATE_ARTICLE,
        PERMISSIONS.EDIT_ARTICLE
    ],

    [ROLES.SUPPORT_MANAGER]: [
        PERMISSIONS.VIEW_SUPPORT,
        PERMISSIONS.CREATE_ARTICLE,
        PERMISSIONS.EDIT_ARTICLE,
        PERMISSIONS.DELETE_ARTICLE,
        PERMISSIONS.PUBLISH_ARTICLE,
        PERMISSIONS.MANAGE_CATEGORIES,
        PERMISSIONS.REVIEW_FEEDBACK,
        PERMISSIONS.VIEW_STATS
    ],

    // USER n'a aucune permission admin
    [ROLES.USER]: []
};


module.exports = { ROLES, PERMISSIONS, ROLE_PERMISSIONS }