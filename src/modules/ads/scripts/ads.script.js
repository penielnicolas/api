const path = require('path');
const fs = require('fs').promises;

const { prisma } = require("../../../config/database");
const { adsPlans, adsPacks } = require("../data");
const adsCategories = require('../config/ads-categories.json');

function pickEscrowFields(obj) {
    const fields = {}

    if (obj.escrowMode !== undefined) fields.escrowMode = obj.escrowMode
    if (obj.escrowRate !== undefined) fields.escrowRate = obj.escrowRate
    if (obj.escrowReleaseDelay !== undefined) fields.escrowReleaseDelay = obj.escrowReleaseDelay
    if (obj.escrowSplitPayment !== undefined) fields.escrowSplitPayment = obj.escrowSplitPayment
    if (obj.escrowMinAmount !== undefined) fields.escrowMinAmount = obj.escrowMinAmount
    if (obj.escrowHighAmount !== undefined) fields.escrowHighAmount = obj.escrowHighAmount

    return fields
}

// ─── requiresVerification automatique ────────────────────────
// true si le mode escrow est MANDATORY, sinon respecte la valeur
// explicite du fichier adsCategories, sinon false par défaut.
function resolveRequiresVerification(obj, parentEscrowMode = null) {
    const effectiveMode = obj.escrowMode ?? parentEscrowMode
    if (effectiveMode === 'MANDATORY') return true
    if (obj.requiresVerification !== undefined) return obj.requiresVerification
    return false
}

async function seedParentFormConfig(parentSlug) {
    const basePath = path.join(__dirname, `../config/modules/${parentSlug}`);

    console.log(`   🔍 Slug reçu: "${parentSlug}"`);
    console.log(`   🔍 Path cherché: ${basePath}`);

    const files = ['field_groups.json', 'fields.json', 'category_forms.json'];

    // Vérifier si le dossier existe
    try {
        await fs.access(basePath);
    } catch {
        console.log(`   📁 Dossier non trouvé: ${basePath}`);
        return null;
    }

    // Vérifier chaque fichier
    for (const file of files) {
        const filePath = path.join(basePath, file);
        try {
            await fs.access(filePath);
        } catch {
            console.log(`   📄 Fichier non trouvé: ${file}`);
            return null;
        }
    }

    try {
        const fieldGroupsData = await fs.readFile(path.join(basePath, 'field_groups.json'), 'utf-8');
        const fieldGroups = JSON.parse(fieldGroupsData);

        const fieldsData = await fs.readFile(path.join(basePath, 'fields.json'), 'utf-8');
        const fields = JSON.parse(fieldsData);

        const formConfigData = await fs.readFile(path.join(basePath, 'category_forms.json'), 'utf-8');
        const formConfig = JSON.parse(formConfigData);

        return { fieldGroups, fields, formConfig };
    } catch (error) {
        console.error(`❌ Erreur de parsing JSON pour "${parentSlug}":`, error.message);
        return null;
    }
}

// ─── Seed principal ──────────────────────────────────────────
exports.createAdsCategories = async () => {
    console.log("\n🚀 Démarrage du seed des catégories d'annonces...\n")

    let created = 0
    let skipped = 0
    let errors = 0

    for (const [index, categoryData] of adsCategories.entries()) {
        const {
            name, slug, image, tier, level,
            baseQuota, proQuota, unitPrice,
            isActive = true,
            children = [],
        } = categoryData

        const parentEscrowFields = pickEscrowFields(categoryData)
        const parentRequiresVerif = resolveRequiresVerification(categoryData)

        try {
            let formConfigJson = null;
            try {
                const config = await seedParentFormConfig(slug);
                if (config) {
                    formConfigJson = {
                        fieldGroups: config.fieldGroups,
                        fields: config.fields,
                        category_forms: config.formConfig
                    }
                    console.log(`   📋 Config formulaire chargée pour "${slug}"`)
                }
            } catch (configError) {
                console.warn(`   ⚠️ Aucune config formulaire trouvée pour "${slug}" (continue sans)`)
            }

            // ── Créer ou mettre à jour le parent ─────────────────
            const parent = await prisma.adCategory.upsert({
                where: { slug },
                update: {
                    name, image, tier,
                    baseQuota, proQuota, unitPrice,
                    isActive,
                    requiresVerification: parentRequiresVerif,
                    order: index,
                    level,
                    formConfig: formConfigJson,
                    ...parentEscrowFields,
                },
                create: {
                    name, slug, image, tier,
                    baseQuota, proQuota, unitPrice,
                    isActive,
                    requiresVerification: parentRequiresVerif,
                    order: index,
                    level,
                    formConfig: formConfigJson,
                    ...parentEscrowFields,
                },
            })

            const escrowLabel = categoryData.escrowMode ?? 'NONE'
            console.log(`  ✓ [${String(index + 1).padStart(2, '0')}] ${name.padEnd(35)} escrow: ${escrowLabel}`)

            // ── Créer ou mettre à jour les enfants ───────────────
            for (const [childIndex, child] of children.entries()) {
                const childEscrowFields = pickEscrowFields(child)
                const childRequiresVerif = resolveRequiresVerification(child, categoryData.escrowMode)
                const childTier = child.tier ?? tier
                const childEscrowMode = child.escrowMode ?? categoryData.escrowMode ?? 'NONE'

                try {
                    // ⭐⭐⭐ CORRECTION ICI : Ne pas inclure le champ "field" s'il est null/undefined
                    const childUpdateData = {
                        name: child.name,
                        tier: childTier,
                        order: childIndex,
                        level: 2,
                        parentId: parent.id,
                        requiresVerification: childRequiresVerif,
                        ...childEscrowFields,
                    }

                    const childCreateData = {
                        name: child.name,
                        slug: child.slug,
                        image: child.image,
                        tier: childTier,
                        order: childIndex,
                        level: child.level || 2,
                        parentId: parent.id,
                        requiresVerification: childRequiresVerif,
                        ...childEscrowFields,
                    }

                    // Seulement ajouter "field" s'il existe vraiment
                    if (child.field) {
                        childUpdateData.field = child.field
                        childCreateData.field = child.field
                    }

                    await prisma.adCategory.upsert({
                        where: { slug: child.slug },
                        update: childUpdateData,
                        create: childCreateData,
                    })

                    const indicator = child.escrowMode
                        ? `  ↳ escrow: ${child.escrowMode}`
                        : '  ↳ hérite parent'

                    console.log(`       └─ ${child.name.padEnd(35)} ${indicator}`)
                    created++

                } catch (childError) {
                    console.error(`       ✗  ${child.name}: ${childError.message}`)
                    errors++
                }
            }

            created++

        } catch (parentError) {
            console.error(`  ✗ Erreur catégorie "${name}": ${parentError.message}`)
            errors++
        }
    }

    console.log('\n' + '─'.repeat(55))
    console.log(`✅ Seed terminé`)
    console.log(`   Créés/mis à jour : ${created}`)
    console.log(`   Erreurs          : ${errors}`)
    console.log('─'.repeat(55) + '\n')
}

exports.createAdsPlans = async () => {
    console.log('🚀 Démarrage de la création des plans...');
    for (const planData of adsPlans) {
        const { name, slug, description, icon, isPopular, plans, stats } = planData;

        // Créer ou mettre à jour le plan de base
        const plan = await prisma.adsPlan.upsert({
            where: { slug },
            update: { name, description, icon, isPopular, stats },
            create: { name, slug, description, icon, isPopular, stats }
        });

        // Pour chaque durée, créer ou mettre à jour la durée associée
        for (const [durationStr, data] of Object.entries(plans)) {
            const duration = parseInt(durationStr);
            await prisma.planDuration.upsert({
                where: { planId_duration: { planId: plan.id, duration } },
                update: {
                    price: data.price,
                    features: data.features,
                    stats: data.stats
                },
                create: {
                    planId: plan.id,
                    duration,
                    price: data.price,
                    features: data.features
                }
            });
        }
    }
    console.log("✅ Plans et durées créés/mis à jour");
};

exports.createAdsPacks = async () => {
    console.log('🚀 Démarrage de la création des packs...');
    for (const packData of adsPacks) {
        const { slug, name, description, duration, price, features, popular } = packData;

        await prisma.adsPack.upsert({
            where: { slug },
            update: {
                name,
                description,
                price,
                duration: duration, // déjà nombre ou null
                features,
                popular,
                isActive: true,
            },
            create: {
                slug,
                name,
                description,
                price,
                duration,
                features,
                popular,
                isActive: true,
            },
        });
        console.log(`✅ Pack ${slug} créé/mis à jour`);
    }
};