const { prisma } = require("../../../config/database");
const { POPULAR_BRANDS_CI, TOYOTA_MODELS, TOYOTA_GENERATIONS } = require("../data");

async function seedCarsCI() {
    console.log('🚗 Seeding car data for Côte d\'Ivoire...');

    try {
        // 1. Create brands
        for (const brandData of POPULAR_BRANDS_CI) {
            const brand = await prisma.carBrand.upsert({
                where: { name: brandData.name },
                update: brandData,
                create: {
                    ...brandData,
                    slug: brandData.name.toLowerCase().replace(/ /g, '-')
                }
            });

            console.log(`✅ Created/Updated brand: ${brand.name}`);

            // 2. Create models for Toyota (exemple)
            if (brand.name === 'Toyota') {
                for (const modelData of TOYOTA_MODELS) {
                    const model = await prisma.carModel.upsert({
                        where: {
                            brandId_slug: {
                                brandId: brand.id,
                                slug: modelData.name.toLowerCase().replace(/ /g, '-')
                            }
                        },
                        update: modelData,
                        create: {
                            ...modelData,
                            brandId: brand.id,
                            slug: modelData.name.toLowerCase().replace(/ /g, '-')
                        }
                    });

                    // 3. Create generations
                    const generations = TOYOTA_GENERATIONS[modelData.name];
                    if (generations) {
                        for (const genData of generations) {
                            const generation = await prisma.carGeneration.upsert({
                                where: {
                                    modelId_slug: {
                                        modelId: model.id,
                                        slug: genData.codeName.toLowerCase()
                                    }
                                },
                                update: genData,
                                create: {
                                    ...genData,
                                    modelId: model.id,
                                    slug: genData.codeName.toLowerCase(),
                                    name: genData.name,
                                }
                            });

                            // 4. Create years for this generation
                            const startYear = genData.startYear;
                            const endYear = genData.endYear || new Date().getFullYear();

                            for (let year = startYear; year <= endYear; year++) {
                                await prisma.carYear.upsert({
                                    where: {
                                        generationId_year: {
                                            generationId: generation.id,
                                            year: year
                                        }
                                    },
                                    update: {},
                                    create: {
                                        generationId: generation.id,
                                        year: year
                                    }
                                });
                            }

                            // 5. Create common trims
                            for (const trimName of TRIMS) {
                                await prisma.carTrim.upsert({
                                    where: {
                                        generationId_slug: {
                                            generationId: generation.id,
                                            slug: trimName.toLowerCase()
                                        }
                                    },
                                    update: { name: trimName },
                                    create: {
                                        generationId: generation.id,
                                        name: trimName,
                                        slug: trimName.toLowerCase()
                                    }
                                });
                            }
                        }
                    }
                }
            }
        }

        console.log('🎉 Car data seeding completed!');
    } catch (error) {
        console.error('❌ Error seeding car data:', error);
    } finally {
        await prisma.$disconnect();
    }
};

module.exports = { seedCarsCI };