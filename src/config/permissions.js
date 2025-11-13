const PERMISSIONS = {
    VIEW: {
        DASHBOARD: 'moderation.dashboard.view',
        ADS_LIST: 'moderation.ads.list',
        AD_DETAILS: 'moderation.ads.details',
        USER_PROFILES: 'moderation.users.view',
        REPORTS: 'moderation.reports.view',
        ANALYTICS: 'moderation.analytics.view'
    },
    MODERATE: {
        ADS: 'moderation.ads.moderate',
        USERS: 'moderation.users.moderate',
        COMMENTS: 'moderation.comments.moderate',
        APPEALS: 'moderation.appeals.handle'
    },
    MANAGE: {
        USERS_BAN: 'moderation.users.ban',
        USERS_UNBAN: 'moderation.users.unban',
        ADS_DELETE: 'moderation.ads.delete',
        ADS_FEATURE: 'moderation.ads.feature',
        CONTENT_DELETE: 'moderation.content.delete'
    },
    TEAM: {
        MEMBERS_VIEW: 'moderation.team.members.view',
        MEMBERS_MANAGE: 'moderation.team.members.manage',
        ASSIGNMENTS: 'moderation.team.assignments.manage',
        PERFORMANCE: 'moderation.team.performance.view'
    },
    CONFIG: {
        CATEGORIES: 'moderation.categories.manage',
        RULES: 'moderation.rules.manage',
        SETTINGS: 'moderation.settings.manage'
    }
};

const ROLE_PERMISSIONS = {
    CONTENT_MODERATOR: [
        PERMISSIONS.VIEW.DASHBOARD,
        PERMISSIONS.VIEW.ADS_LIST,
        PERMISSIONS.VIEW.AD_DETAILS,
        PERMISSIONS.MODERATE.ADS,
        PERMISSIONS.MODERATE.COMMENTS
    ],
    AD_MODERATOR: [
        PERMISSIONS.VIEW.DASHBOARD,
        PERMISSIONS.VIEW.ADS_LIST,
        PERMISSIONS.VIEW.AD_DETAILS,
        PERMISSIONS.MODERATE.ADS,
        PERMISSIONS.MODERATE.COMMENTS,
        PERMISSIONS.MODERATE.APPEALS,
        PERMISSIONS.MANAGE.ADS_DELETE
    ],
    SUPPORT_MODERATOR: [
        PERMISSIONS.VIEW.DASHBOARD,
        PERMISSIONS.VIEW.USER_PROFILES,
        PERMISSIONS.VIEW.REPORTS,
        PERMISSIONS.MODERATE.USERS,
        PERMISSIONS.MANAGE.USERS_BAN
    ],
    QUALITY_ASSURANCE: [
        PERMISSIONS.VIEW.DASHBOARD,
        PERMISSIONS.VIEW.ADS_LIST,
        PERMISSIONS.VIEW.AD_DETAILS,
        PERMISSIONS.MODERATE.ADS,
        PERMISSIONS.MODERATE.COMMENTS,
        PERMISSIONS.MODERATE.APPEALS,
        PERMISSIONS.MANAGE.ADS_DELETE,
        PERMISSIONS.VIEW.ANALYTICS,
        PERMISSIONS.TEAM.PERFORMANCE
    ],
    TEAM_LEAD: [
        PERMISSIONS.VIEW.DASHBOARD,
        PERMISSIONS.VIEW.ADS_LIST,
        PERMISSIONS.VIEW.AD_DETAILS,
        PERMISSIONS.MODERATE.ADS,
        PERMISSIONS.MODERATE.COMMENTS,
        PERMISSIONS.MODERATE.APPEALS,
        PERMISSIONS.MANAGE.ADS_DELETE,
        PERMISSIONS.VIEW.ANALYTICS,
        PERMISSIONS.TEAM.PERFORMANCE,
        PERMISSIONS.TEAM.MEMBERS_VIEW,
        PERMISSIONS.TEAM.ASSIGNMENTS,
        PERMISSIONS.CONFIG.CATEGORIES
    ],
    MODERATION_MANAGER: [
        PERMISSIONS.VIEW.DASHBOARD,
        PERMISSIONS.VIEW.ADS_LIST,
        PERMISSIONS.VIEW.AD_DETAILS,
        PERMISSIONS.MODERATE.ADS,
        PERMISSIONS.MODERATE.COMMENTS,
        PERMISSIONS.MODERATE.APPEALS,
        PERMISSIONS.MANAGE.ADS_DELETE,
        PERMISSIONS.VIEW.ANALYTICS,
        PERMISSIONS.TEAM.PERFORMANCE,
        PERMISSIONS.TEAM.MEMBERS_VIEW,
        PERMISSIONS.TEAM.ASSIGNMENTS,
        PERMISSIONS.CONFIG.CATEGORIES,
        PERMISSIONS.TEAM.MEMBERS_MANAGE,
        PERMISSIONS.CONFIG.RULES,
        PERMISSIONS.CONFIG.SETTINGS,
        PERMISSIONS.MANAGE.ADS_FEATURE
    ]
};

module.exports = {
    PERMISSIONS,
    ROLE_PERMISSIONS
}