const path = require('path');
const fs = require('fs').promises;
const { prisma } = require("../config/database");
const { admins, categories, sections, topics, articles } = require("../data");
const { hashPassword } = require("../utils/jwt");
const { createMockData } = require('./mockHelpData');
const { ROLES } = require('../utils/roles');
const PLANS_DATA = require('../config/plans');
const { update } = require('../modules/moderation/controllers/support.controller');
const { testMailConnection } = require('../config/smtp');
const { testCloudConnection } = require('../config/cloudinary');
const { createAdsCategories, createAdsPlans, createAdsPacks } = require('../modules/ads/scripts/ads.script');
const { createSupportSeed } = require('../modules/moderation/scripts/support.script');


async function createAdminUsers() {
    console.log('👥 Vérification des administrateurs existants...');

    // Vérifier si des administrateurs existent déjà
    const existingAdmins = await prisma.user.findMany({
        where: {
            role: {
                in: [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.AD_MODERATOR, ROLES.USER_MODERATOR]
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
        try {
            const hash = await hashPassword(admin.password);

            // Créer l'utilisateur
            const user = await prisma.user.create({
                data: {
                    firstName: admin.firstName,
                    lastName: admin.lastName,
                    isActive: admin.isActive,
                    password: hash,
                    role: admin.role,
                    gender: 'MALE',
                    createdAt: new Date(),
                    updatedAt: new Date()
                }
            });

            const consentSettings = await prisma.userConsent.findUnique({
                where: { userId: user.id },
                select: {
                    emailMarketing: true,
                    smsMarketing: true,
                    pushNotifications: true,
                    personalizedAds: true,
                    personalizedContent: true,
                    dataSharingThirdParty: true,
                    collectLocation: true,
                    collectDeviceInfo: true,
                    collectBehavioralData: true,
                    collectTransactionData: true,
                }
            });

            console.log(`✅ Utilisateur créé: ${admin.firstName} ${admin.lastName} (${admin.role}) avec les consentements suivants: ${consentSettings}`);

            // Créer l'email
            await prisma.userEmail.create({
                data: {
                    email: admin.email,
                    userId: user.id,
                    verified: admin.emailVerified,
                    types: ['PRIMARY', 'CONTACT'],
                    verifiedAt: admin.emailVerified ? new Date() : null
                }
            });

            // Créer le téléphone
            await prisma.userPhone.create({
                data: {
                    phone: admin.phone,
                    userId: user.id,
                    verified: admin.phoneVerified,
                    types: ['PRIMARY', 'CONTACT'],
                    verifiedAt: admin.phoneVerified ? new Date() : null
                }
            });

            console.log(`📧 Email et téléphone ajoutés pour ${admin.firstName}`);
        } catch (error) {
            console.error(`❌ Erreur lors de la création de ${admin.email}:`, error.message);
        }
    }
}


exports.main = async () => {
    try {
        // await createMockData();

        console.log('🚀 Démarrage du seeding...');

        // await createPermissions();
        await createAdminUsers();

        await testMailConnection();

        await testCloudConnection();

        await createAdsCategories();

        await createAdsPlans();

        await createAdsPacks();

        await createSupportSeed();

        console.log('🌱 Début du seeding Help...');
        // for (const sectionData of sections) {
        //     await prisma.helpSection.upsert({
        //         where: { slug: sectionData.slug },
        //         update: sectionData,
        //         create: sectionData
        //     })
        //     console.log(`✅ Section créée: ${sectionData.name}`)
        // }

        // for (const topicData of topics) {
        //     await prisma.helpTopic.upsert({
        //         where: { slug: topicData.slug },
        //         update: topicData,
        //         create: topicData
        //     })
        //     console.log(`✅ Topic créé: ${topicData.title}`)
        // }

        // for (const articleData of articles) {
        //     await prisma.helpArticle.upsert({
        //         where: { slug: articleData.slug },
        //         update: articleData,
        //         create: articleData
        //     })
        //     console.log(`✅ Article créé: ${articleData.title}`)
        // }

        console.log('🎉 Seed terminé avec succès!');
    } catch (error) {
        console.error('❌ Erreur lors du seed:', error);
        throw error;
    }
}