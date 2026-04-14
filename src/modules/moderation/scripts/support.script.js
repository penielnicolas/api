const { prisma } = require("../../../config/database");
const {supportCategories, supportArticles} =require('../data')
const apps = [
    { name: "AdsCity Account", slug: 'account' },
    { name: "AdsCity Ads", slug: 'ads' },
];

exports.createSupportSeed = async () => {
    console.log('🌱 Seeding support system...');

    // 1. Créer les racines (applications)
    const rootMap = {};
    for (const app of apps) {
        const root = await prisma.supportCategory.upsert({
            where: { slug: app.slug },
            update: { name: app.name },
            create: {
                name: app.name,
                slug: app.slug,
                description: `Aide pour ${app.name}`,
                isActive: true,
            },
        });
        rootMap[app.slug] = root.id;
    }

    // 2. Créer les catégories support avec parent
    const createdCategories = [];
    for (const cat of supportCategories) {
        const parentId = rootMap[cat.parentSlug];
        if (!parentId) {
            console.warn(`⚠️ Parent non trouvé pour la catégorie ${cat.name}`);
            continue;
        }
        const created = await prisma.supportCategory.upsert({
            where: { slug: cat.slug },
            update: {
                name: cat.name,
                description: cat.description,
                parentId,
            },
            create: {
                name: cat.name,
                slug: cat.slug,
                description: cat.description,
                parentId,
                isActive: true,
            },
        });
        createdCategories.push(created);
        console.log(`✅ Catégorie : ${cat.name} (sous ${cat.parentSlug})`);
    }

    // 3. Récupérer un auteur admin
    const adminUser = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
    if (!adminUser) {
        console.warn('⚠️ Aucun utilisateur admin trouvé pour l’auteur des articles.');
        return;
    }

    // 4. Créer les articles (liés aux catégories via leur slug)
    for (const article of supportArticles) {
        const category = createdCategories.find(c => c.slug === article.categorySlug);
        if (!category) {
            console.warn(`⚠️ Catégorie non trouvée pour l'article "${article.title}"`);
            continue;
        }

        await prisma.supportArticle.upsert({
            where: { slug: article.slug },
            update: {
                title: article.title,
                summary: article.summary,
                content: article.content,
                categoryId: category.id,
                authorId: adminUser.id,
                status: 'PUBLISHED',
                tags: article.tags,
                publishedAt: new Date(),
            },
            create: {
                title: article.title,
                slug: article.slug,
                summary: article.summary,
                content: article.content,
                categoryId: category.id,
                authorId: adminUser.id,
                status: 'PUBLISHED',
                tags: article.tags,
                publishedAt: new Date(),
            },
        });
        console.log(`✅ Article : ${article.title}`);
    }

    console.log('🎉 Support seed terminé !');
};