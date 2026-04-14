const { prisma } = require("../../../config/database");
const CATALOG = require("../data");

async function main() {
    for (const category of CATALOG) {
        await prisma.serviceCategory.upsert({
            where: { slug: category.slug },
            update: {},
            create: {
                name: category.name,
                slug: category.slug,
                icon: category.icon,
                services: {
                    create: category.services
                }
            }
        })
    }
};

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());