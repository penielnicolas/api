const { prisma } = require("../../../config/database");
const categories = require("../data/json/market-category.json");

const seedMarketCategories = async() => {
    console.log("🌱 Seeding categories...");

    for (const family of categories) {
        const level1 = await prisma.marketCategory.upsert({
            where: { slug: family.slug },
            update: {},
            create: {
                name: family.name,
                slug: family.slug,
                image: family.image,
                level: 1,
                isFinal: false,
            },
        });

        for (const category of family.children) {
            const hasChildren = category.children && category.children.length > 0;

            const level2 = await prisma.marketCategory.upsert({
                where: { slug: category.slug },
                update: {},
                create: {
                    name: category.name,
                    slug: category.slug,
                    level: 2,
                    parentId: level1.id,
                    isFinal: !hasChildren,
                },
            });

            if (hasChildren) {
                for (const sub of category.children) {
                    await prisma.marketCategory.upsert({
                        where: { slug: sub.slug },
                        update: {},
                        create: {
                            name: sub.name,
                            slug: sub.slug,
                            level: 3,
                            parentId: level2.id,
                            isFinal: true,
                        },
                    });
                }
            }
        }
    }

    console.log("✅ Categories seeded successfully");
};

module.exports = { seedMarketCategories };