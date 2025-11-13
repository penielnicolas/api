const path = require('path');
const fs = require('fs').promises;
const { prisma } = require("../config/database");
const { admins, categories, sections, topics, articles } = require("../data");
const { hashPassword } = require("../utils/jwt");
const { PERMISSIONS, ROLE_PERMISSIONS } = require('../config/permissions');

async function createPermissions() {
    console.log('🔧 Création des permissions...');

    const allPermissions = [
        // Permissions VIEW
        { name: PERMISSIONS.VIEW.DASHBOARD, description: 'Voir le tableau de bord de modération', category: 'view' },
        { name: PERMISSIONS.VIEW.ADS_LIST, description: 'Voir la liste des annonces', category: 'view' },
        { name: PERMISSIONS.VIEW.AD_DETAILS, description: 'Voir les détails des annonces', category: 'view' },
        { name: PERMISSIONS.VIEW.USER_PROFILES, description: 'Voir les profils utilisateurs', category: 'view' },
        { name: PERMISSIONS.VIEW.REPORTS, description: 'Voir les rapports', category: 'view' },
        { name: PERMISSIONS.VIEW.ANALYTICS, description: 'Voir les analytics', category: 'view' },

        // Permissions MODERATE
        { name: PERMISSIONS.MODERATE.ADS, description: 'Modérer les annonces', category: 'moderate' },
        { name: PERMISSIONS.MODERATE.USERS, description: 'Modérer les utilisateurs', category: 'moderate' },
        { name: PERMISSIONS.MODERATE.COMMENTS, description: 'Modérer les commentaires', category: 'moderate' },
        { name: PERMISSIONS.MODERATE.APPEALS, description: 'Gérer les appels', category: 'moderate' },

        // Permissions MANAGE
        { name: PERMISSIONS.MANAGE.USERS_BAN, description: 'Bannir des utilisateurs', category: 'manage' },
        { name: PERMISSIONS.MANAGE.USERS_UNBAN, description: 'Débannir des utilisateurs', category: 'manage' },
        { name: PERMISSIONS.MANAGE.ADS_DELETE, description: 'Supprimer des annonces', category: 'manage' },
        { name: PERMISSIONS.MANAGE.ADS_FEATURE, description: 'Mettre en avant des annonces', category: 'manage' },
        { name: PERMISSIONS.MANAGE.CONTENT_DELETE, description: 'Supprimer du contenu', category: 'manage' },

        // Permissions TEAM
        { name: PERMISSIONS.TEAM.MEMBERS_VIEW, description: 'Voir les membres de l\'équipe', category: 'team' },
        { name: PERMISSIONS.TEAM.MEMBERS_MANAGE, description: 'Gérer les membres de l\'équipe', category: 'team' },
        { name: PERMISSIONS.TEAM.ASSIGNMENTS, description: 'Gérer les assignations', category: 'team' },
        { name: PERMISSIONS.TEAM.PERFORMANCE, description: 'Voir les performances de l\'équipe', category: 'team' },

        // Permissions CONFIG
        { name: PERMISSIONS.CONFIG.CATEGORIES, description: 'Gérer les catégories', category: 'config' },
        { name: PERMISSIONS.CONFIG.RULES, description: 'Gérer les règles', category: 'config' },
        { name: PERMISSIONS.CONFIG.SETTINGS, description: 'Gérer les paramètres', category: 'config' }
    ];

    for (const permission of allPermissions) {
        await prisma.permission.upsert({
            where: { name: permission.name },
            update: permission,
            create: permission
        });
    }

    console.log('✅ Permissions créées avec succès');
}

async function createAdminUsers() {
    console.log('👥 Vérification des administrateurs existants...');

    // Vérifier si des administrateurs existent déjà
    const existingAdmins = await prisma.user.findMany({
        where: {
            role: {
                in: ['SUPER_ADMIN', 'ADMIN', 'MODERATOR']
            }
        }
    });

    // Si des administrateurs existent déjà, ne rien faire
    if (existingAdmins.length > 0) {
        console.log('ℹ️ Des administrateurs existent déjà dans la base de données.');
        return;
    }

    console.log('🔧 Création des comptes administrateurs...');

    for (const admin of admins) {
        const hash = await hashPassword(admin.password);

        // Créer l'utilisateur
        const user = await prisma.user.create({
            data: {
                firstName: admin.firstName,
                lastName: admin.lastName,
                isActive: admin.isActive,
                password: hash,
                role: admin.role,
                moderationRole: admin.moderationRole,
                createdAt: new Date(),
                updatedAt: new Date()
            }
        });

        console.log(`✅ Utilisateur créé: ${admin.firstName} ${admin.lastName} (${admin.role})`);

        // Créer l'email
        await prisma.email.create({
            data: {
                email: admin.email,
                userId: user.id,
                verified: admin.emailVerified,
                types: ['PRIMARY', 'CONTACT'],
                verifiedAt: admin.emailVerified ? new Date() : null
            }
        });

        // Créer le téléphone
        await prisma.phone.create({
            data: {
                phone: admin.phone,
                userId: user.id,
                verified: admin.phoneVerified,
                types: ['PRIMARY', 'CONTACT'],
                verifiedAt: admin.phoneVerified ? new Date() : null
            }
        });

        // Assigner les permissions selon le rôle de modération
        if (admin.moderationRole && ROLE_PERMISSIONS[admin.moderationRole]) {
            const permissions = ROLE_PERMISSIONS[admin.moderationRole];

            for (const permissionName of permissions) {
                const permission = await prisma.permission.findUnique({
                    where: { name: permissionName }
                });

                if (permission) {
                    await prisma.user.update({
                        where: { id: user.id },
                        data: {
                            permissions: {
                                connect: { id: permission.id }
                            }
                        }
                    });
                }
            }

            console.log(`🔐 Permissions assignées à ${admin.firstName}: ${permissions.length} permissions`);
        }
    }
}

async function createModerationTeams() {
    console.log('🏢 Création des équipes de modération...');

    const teams = [
        {
            name: 'Équipe Annonces',
            slug: 'ad-moderation',
            description: 'Équipe spécialisée dans la modération des annonces',
            color: '#3B82F6'
        },
        {
            name: 'Équipe Support',
            slug: 'support-moderation',
            description: 'Équipe spécialisée dans le support et la modération utilisateur',
            color: '#10B981'
        },
        {
            name: 'Équipe Contenu',
            slug: 'content-moderation',
            description: 'Équipe spécialisée dans la modération du contenu',
            color: '#F59E0B'
        }
    ];

    for (const teamData of teams) {
        await prisma.moderationTeam.upsert({
            where: { slug: teamData.slug },
            update: teamData,
            create: teamData
        });

        console.log(`✅ Équipe créée: ${teamData.name}`);
    }
}

async function assignUsersToTeams() {
    console.log('👥 Assignation des utilisateurs aux équipes...');

    // Récupérer les utilisateurs et équipes
    const users = await prisma.user.findMany({
        where: { role: { in: ['MODERATOR', 'ADMIN', 'SUPER_ADMIN'] } },
        include: { emails: true }
    });

    const teams = await prisma.moderationTeam.findMany();

    const assignments = [
        { userEmail: 'superadmin@adscity.net', teamSlug: 'ad-moderation', role: 'MANAGER' },
        { userEmail: 'admin@adscity.net', teamSlug: 'support-moderation', role: 'MANAGER' },
        { userEmail: 'moderator@adscity.net', teamSlug: 'ad-moderation', role: 'MEMBER' }
    ];

    for (const assignment of assignments) {
        const user = users.find(u => u.emails.some(e => e.email === assignment.userEmail));
        const team = teams.find(t => t.slug === assignment.teamSlug);

        if (user && team) {
            await prisma.teamMember.upsert({
                where: {
                    userId_teamId: {
                        userId: user.id,
                        teamId: team.id
                    }
                },
                update: { role: assignment.role },
                create: {
                    userId: user.id,
                    teamId: team.id,
                    role: assignment.role
                }
            });

            console.log(`✅ ${assignment.userEmail} assigné à ${team.name} (${assignment.role})`);
        }
    }
}


exports.main = async () => {
    try {
        for (const category of categories) {
            // Check if category already exists
            const existingCategory = await prisma.adCategory.findUnique({
                where: { slug: category.slug }
            });

            if (!existingCategory) {
                const parent = await prisma.adCategory.create({
                    data: {
                        name: category.name,
                        slug: category.slug,
                        image: category.image,
                        level: 1,
                    }
                });

                for (const child of category.children) {
                    const existingChild = await prisma.adCategory.findUnique({
                        where: { slug: child.slug }
                    });

                    const formSchemaPath = path.join(__dirname, `../data/forms/${child.slug}.form.json`);
                    const formSchemaData = await fs.readFile(formSchemaPath, 'utf8');
                    const parsed = JSON.parse(formSchemaData);

                    if (!existingChild) {
                        await prisma.adCategory.create({
                            data: {
                                name: child.name,
                                slug: child.slug,
                                image: child.image,
                                parentId: parent.id,
                                level: 2,
                                formSchema: parsed
                            }
                        });
                    }
                }
            }
        }

        console.log('🚀 Démarrage du seeding...');

        await createPermissions();
        await createAdminUsers();
        await createModerationTeams();
        await assignUsersToTeams();

        console.log('🎉 Seeding terminé avec succès!');
        console.log('\n📋 Comptes créés:');
        console.log('   Super Admin: superadmin@adscity.net / MySuperAdminPassword123@!');
        console.log('   Admin: admin@adscity.net / MyAdminPassword123@!');
        console.log('   Moderator: moderator@adscity.net / MyModeratorPassword123@!');
        console.log('   User: user@adscity.net / MyUserPassword123@!');

        console.log('🌱 Début du seeding Help...');
        for (const sectionData of sections) {
            await prisma.helpSection.upsert({
                where: { slug: sectionData.slug },
                update: sectionData,
                create: sectionData
            })
            console.log(`✅ Section créée: ${sectionData.name}`)
        }

        for (const topicData of topics) {
            await prisma.helpTopic.upsert({
                where: { slug: topicData.slug },
                update: topicData,
                create: topicData
            })
            console.log(`✅ Topic créé: ${topicData.title}`)
        }

        for (const articleData of articles) {
            await prisma.helpArticle.upsert({
                where: { slug: articleData.slug },
                update: articleData,
                create: articleData
            })
            console.log(`✅ Article créé: ${articleData.title}`)
        }

        console.log('🎉 Seed terminé avec succès!');
    } catch (error) {
        console.error('❌ Erreur lors du seed:', error);
        throw error;
    }
}