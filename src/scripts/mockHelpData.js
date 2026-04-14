const { faker } = require("@faker-js/faker");
const { prisma } = require("../config/database");

// Catégories et thèmes réalistes
const SECTIONS = [
    {
        slug: 'account',
        name: 'Compte & Profil',
        description: 'Gérez votre compte, profil et paramètres de sécurité',
        icon: '👤',
        isActive: true,
        sortOrder: 10
    },
    {
        slug: 'ads',
        name: 'Gestion des annonces',
        description: 'Créez, gérez et optimisez vos annonces publicitaires',
        icon: '📢',
        isActive: true,
        sortOrder: 20
    },
    {
        slug: 'beauty',
        name: 'Salons de beauté',
        description: 'Solutions dédiées aux professionnels de la beauté',
        icon: '💅',
        isActive: true,
        sortOrder: 30
    },
];

const TOPICS_BY_SECTION = {
    'account': [
        'Inscription & Connexion',
        'Mot de passe & Sécurité',
        'Profil & Préférences',
        'Notifications',
        'Confidentialité'
    ],
    'ads': [
        'Création d\'annonce',
        'Budget & Enchères',
        'Ciblage & Audience',
        'Performance & Analytics',
        'Modération & Règles'
    ],
    'beauty': [
        'Réservations en ligne',
        'Gestion du calendrier',
        'Promotions & Offres',
        'Fidélisation clients',
        'Avis & Réputation'
    ],
};

// Contenu markdown réaliste pour les articles
function generateArticleContent(topic) {
    const steps = faker.number.int({ min: 3, max: 7 });
    const paragraphs = [];

    paragraphs.push(`## ${faker.lorem.sentence(6)}`);
    paragraphs.push(faker.lorem.paragraphs(2));

    for (let i = 1; i <= steps; i++) {
        paragraphs.push(`### Étape ${i} : ${faker.lorem.words(4)}`);
        paragraphs.push(faker.lorem.paragraph());
        paragraphs.push('```' + faker.helpers.arrayElement(['javascript', 'json', 'bash', 'html']) + '\n' +
            faker.lorem.sentence(8) + '\n' +
            '```');
    }

    paragraphs.push('## Questions fréquentes');
    const faqs = faker.number.int({ min: 2, max: 5 });
    for (let i = 0; i < faqs; i++) {
        paragraphs.push(`**Q : ${faker.lorem.sentence()}**`);
        paragraphs.push(`R : ${faker.lorem.paragraph()}`);
    }

    return paragraphs.join('\n\n');
};

async function createMockData() {
    console.log('🚀 Démarrage de la génération des données mock...');

    try {
        // Nettoyer les données existantes
        await prisma.helpArticle.deleteMany({});
        await prisma.helpTopic.deleteMany({});
        await prisma.helpSection.deleteMany({});

        console.log('🗑️ Anciennes données supprimées');

        // Créer les sections
        const sections = [];
        for (const sectionData of SECTIONS) {
            const section = await prisma.helpSection.create({
                data: sectionData
            });
            sections.push(section);
            console.log(`✅ Section créée : ${section.name}`);
        }

        // Créer les topics
        const topics = [];
        for (const section of sections) {
            const sectionTopics = TOPICS_BY_SECTION[section.slug] || [];

            for (const [index, topicTitle] of sectionTopics.entries()) {
                const topic = await prisma.helpTopic.create({
                    data: {
                        title: topicTitle,
                        slug: faker.helpers.slugify(topicTitle).toLowerCase(),
                        description: faker.lorem.sentence(),
                        isActive: true,
                        sortOrder: index * 10,
                        sectionId: section.id
                    }
                });
                topics.push(topic);
                console.log(`  📁 Topic créé : ${topic.title}`);
            }
        }

        // Créer les articles
        let articleCount = 0;
        for (const section of sections) {
            const sectionTopics = topics.filter(t => t.sectionId === section.id);

            // Articles par topic (3-8 articles par topic)
            for (const topic of sectionTopics) {
                const articleCountForTopic = faker.number.int({ min: 3, max: 8 });

                for (let i = 0; i < articleCountForTopic; i++) {
                    const title = faker.lorem.sentence(5);
                    const slug = faker.helpers.slugify(title).toLowerCase();

                    await prisma.helpArticle.create({
                        data: {
                            title,
                            slug,
                            content: generateArticleContent(topic.title),
                            excerpt: faker.lorem.sentences(2),
                            category: faker.helpers.arrayElement(['guide', 'tutoriel', 'faq', 'reference']),
                            isPublished: faker.datatype.boolean(0.9), // 90% publiés
                            viewCount: faker.number.int({ min: 0, max: 5000 }),
                            helpfulCount: faker.number.int({ min: 0, max: 100 }),
                            notHelpfulCount: faker.number.int({ min: 0, max: 20 }),
                            sectionId: section.id,
                            topicId: topic.id,
                            authorId: faker.string.uuid() // Simuler un ID d'auteur
                        }
                    });

                    articleCount++;
                    if (articleCount % 10 === 0) {
                        console.log(`📝 ${articleCount} articles créés...`);
                    }
                }
            }

            // Articles généraux pour la section (sans topic spécifique)
            const generalArticlesCount = faker.number.int({ min: 2, max: 5 });
            for (let i = 0; i < generalArticlesCount; i++) {
                const title = `Général - ${faker.lorem.words(4)}`;
                const slug = faker.helpers.slugify(title).toLowerCase();

                await prisma.helpArticle.create({
                    data: {
                        title,
                        slug,
                        content: generateArticleContent(section.name),
                        excerpt: faker.lorem.sentences(2),
                        category: 'general',
                        isPublished: true,
                        viewCount: faker.number.int({ min: 100, max: 3000 }),
                        helpfulCount: faker.number.int({ min: 10, max: 80 }),
                        notHelpfulCount: faker.number.int({ min: 0, max: 10 }),
                        sectionId: section.id,
                        topicId: null,
                        authorId: faker.string.uuid()
                    }
                });

                articleCount++;
            }
        }

        console.log(`\n🎉 Génération terminée !`);
        console.log(`📊 Résumé :`);
        console.log(`   • ${sections.length} sections`);
        console.log(`   • ${topics.length} topics`);
        console.log(`   • ${articleCount} articles`);

        // Afficher un exemple de données
        const sampleArticle = await prisma.helpArticle.findFirst({
            include: {
                section: true,
                topic: true
            }
        });

        console.log(`\n📄 Exemple d'article :`);
        console.log(`   Titre: ${sampleArticle.title}`);
        console.log(`   Section: ${sampleArticle.section.name}`);
        console.log(`   Topic: ${sampleArticle.topic?.title || 'Aucun'}`);
        console.log(`   Vues: ${sampleArticle.viewCount}`);

    } catch (error) {
        console.error('❌ Erreur lors de la génération :', error);
    } finally {
        await prisma.$disconnect();
    }
};


module.exports = { createMockData };
