

// ─── Paramètre de décroissance temporelle ────────────────────
// λ = 0.05 → demi-vie ≈ 14h
// λ = 0.1  → demi-vie ≈ 7h  (plus rapide, favorise la fraîcheur)

const { prisma } = require("../config/database")

// λ = 0.02 → demi-vie ≈ 35h (plus lent, favorise les contenus populaires)
const DECAY_LAMBDA = 0.05

// ─── Boost géographique (appliqué au runtime, pas dans le score) ─
// Ces constantes sont utilisées dans feedService.getFeed(), pas ici.
const GEO_BOOST = 1.5   // Même ville → ×1.5
const FOLLOW_BOOST = 2.0   // Vendeur suivi → ×2.0
const CATEGORY_BOOST = 1.3 // Catégorie favorite → ×1.3

// ═════════════════════════════════════════════════════════════
// CALCUL DU FEED SCORE
// ═════════════════════════════════════════════════════════════
/**
 * Calcule le feedScore d'une annonce à partir de ses compteurs
 * et de son âge en heures.
 *
 * @param {Object} ad  — objet Ad depuis Prisma
 * @returns {number}   — score brut après décroissance
 */
function computeScore(ad) {
    // Âge en heures depuis la publication
    const ageHours = (Date.now() - new Date(ad.createdAt).getTime()) / 3_600_000

    // Score brut = somme pondérée des interactions
    const rawScore =
        (ad.likeCount ?? 0) * 2.0 +
        (ad.loveCount ?? 0) * 2.5 +
        (ad.repostCount ?? 0) * 5.0 +
        (ad.commentsCount ?? 0) * 3.0 +
        (ad.savedCount ?? 0) * 2.0 +
        (ad.messageCount ?? 0) * 4.0 +
        (ad.clickedCount ?? 0) * 0.5 +
        (ad.viewedCount ?? 0) * 0.1

    // Décroissance exponentielle selon l'âge
    // Les nouvelles annonces bénéficient d'un plancher minimum
    const decayFactor = Math.exp(-DECAY_LAMBDA * ageHours)
    const freshnessFloor = Math.exp(-DECAY_LAMBDA * 2) // plancher à 2h de vie

    return rawScore * Math.max(decayFactor, freshnessFloor * 0.1)
}

// ═════════════════════════════════════════════════════════════
// JOB PRINCIPAL
// ═════════════════════════════════════════════════════════════
async function run() {
    const start = Date.now()
    console.log(`[feedScoreJob] Démarrage — ${new Date().toISOString()}`)

    let updated = 0
    let errors = 0

    // Traiter par batch de 500 pour éviter la surcharge mémoire
    const BATCH_SIZE = 500
    let cursor = null

    while (true) {
        // Récupérer un batch d'annonces actives
        const ads = await prisma.ad.findMany({
            where: { status: 'APPROVED' },
            take: BATCH_SIZE,
            ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
            select: {
                id: true,
                createdAt: true,
                likeCount: true,
                loveCount: true,
                repostedCount: true,
                commentsCount: true,
                savedCount: true,
                // messageCount: true,
                clickedCount: true,
                viewedCount: true,
            },
            orderBy: { id: 'asc' },
        })

        if (ads.length === 0) break

        // Calculer et mettre à jour en parallèle (par sous-batch de 50)
        const subBatches = chunk(ads, 50)

        for (const batch of subBatches) {
            const updates = batch.map(ad => {
                const score = computeScore(ad)
                return prisma.ad.update({
                    where: { id: ad.id },
                    data: {
                        feedScore: score,
                        feedScoredAt: new Date(),
                    },
                }).catch(err => {
                    console.error(`[feedScoreJob] Update failed for ${ad.id}:`, err.message)
                    errors++
                    return null
                })
            })

            await Promise.all(updates)
            updated += batch.length
        }

        cursor = ads[ads.length - 1].id

        // Petite pause entre les batches pour ne pas saturer la BDD
        await sleep(100)
    }

    const duration = ((Date.now() - start) / 1000).toFixed(1)
    console.log(`[feedScoreJob] Terminé en ${duration}s — ${updated} annonces mises à jour, ${errors} erreurs`)

    return { updated, errors, duration }
}

// ─── Helpers ─────────────────────────────────────────────────
function chunk(array, size) {
    const chunks = []
    for (let i = 0; i < array.length; i += size) {
        chunks.push(array.slice(i, i + size))
    }
    return chunks
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
}

module.exports = {
    run,
    computeScore,
    DECAY_LAMBDA,
    GEO_BOOST,
    FOLLOW_BOOST,
    CATEGORY_BOOST,
}