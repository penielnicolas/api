const { prisma } = require("../../../config/database");
const DEFAULT_LIMITS = require("../config/quotas");
const { formatPlanForDisplay } = require("../utils/plan.utils");

class PlansService {
    async getAllPlans() {
        const plans = await prisma.adsPlan.findMany({
            where: { isActive: true, slug: { notIn: ['enterprise'] } },
            orderBy: { id: 'asc' },
            include: {
                durations: {

                }
            }
        });
        return plans;
    };

    async getPlanBySlug(slug) {
        const plans = await prisma.adsPlan.findUnique({
            where: {
                slug,
                isActive: true,
            },
            include: {
                durations: {
                    orderBy: { duration: 'asc' }
                }
            }
        });
        return plans;
    };

    async getUserQuotas(userId) {
        console.log('📊 Récupération des quotas pour userId:', userId);
        const subscription = await prisma.adsSubscription.findFirst({
            where: { userId, status: 'ACTIVE', endDate: { gt: new Date() } },
            include: { plan: true }
        });

        const isFreeUser = !subscription; // Pas d'abonnement actif

        // Compter les annonces de l'utilisateur (statuts : ACTIVE, PENDING)
        const totalAdsUsed = await prisma.ad.count({
            where: { userId, status: { in: ['ACTIVE', 'PENDING'] } }
        });

        // Compter les annonces par catégorie
        const adsByCategory = await prisma.ad.groupBy({
            by: ['categoryId'],
            where: { userId, status: { in: ['ACTIVE', 'PENDING'] } },
            _count: true
        });

        // Récupérer toutes les catégories principales
        const categories = await prisma.adCategory.findMany({
            where: { isActive: true, level: 1 },
            select: { id: true, name: true, slug: true, tier: true }
        });

        // Construire la réponse
        const quotasByCategory = categories.map(cat => {
            const used = adsByCategory.find(a => a.categoryId === cat.id)?._count || 0;
            let total = 0;

            if (isFreeUser) {
                // Utiliser DEFAULT_LIMITS pour le plan gratuit
                const limitConfig = DEFAULT_LIMITS[cat.slug] || DEFAULT_LIMITS.other;
                total = limitConfig.limit;
            } else {
                // Utilisateur payant : utiliser les features de l'abonnement
                const features = subscription.features;
                if (cat.tier === 'PUBLIC') {
                    total = features.publicQuota || 0;
                } else if (cat.tier === 'PREMIUM') {
                    const quota = features.premiumQuotas?.[cat.slug];
                    total = quota === -1 ? Infinity : (quota || 0);
                } else if (cat.tier === 'BUSINESS') {
                    const quota = features.businessQuotas?.[cat.slug];
                    total = quota === -1 ? Infinity : (quota || 0);
                }
            }

            return {
                categoryId: cat.id,
                name: cat.name,
                slug: cat.slug,
                used,
                total,
                remaining: Math.max(0, total - used)
            };
        });

        // Pour le total des annonces (maxAds)
        let maxTotal = 0;
        if (isFreeUser) {
            // Pour le plan gratuit, le total global est la somme des limites des catégories ? Ou une valeur fixe ?
            // On peut prendre la somme des limites par catégorie, mais c'est complexe.
            // Mieux : utiliser une constante globale, par exemple 3 pour le gratuit (ou la somme des catégories "other" seulement ?)
            // Pour simplifier, on va prendre la limite de la catégorie "other" (3) car c'est la principale.
            // Mais vous pouvez aussi calculer la somme des limites de toutes les catégories.
            const otherLimit = DEFAULT_LIMITS.other.limit;
            // On additionne les limites de toutes les catégories (auto, real-estate, other)
            const autoLimit = DEFAULT_LIMITS.auto?.limit || 0;
            const realEstateLimit = DEFAULT_LIMITS['real-estate']?.limit || 0;
            maxTotal = otherLimit + autoLimit + realEstateLimit;
            // Ou simplement 3 (plus simple)
            maxTotal = 3; // Pour rester cohérent avec le message "3 annonces par mois"
        } else {
            maxTotal = subscription.features.maxAds === -1 ? Infinity : subscription.features.maxAds;
        }

        return {
            totalAds: {
                used: totalAdsUsed,
                total: maxTotal,
            },
            byCategory: quotasByCategory,
            subscription: subscription ? { plan: subscription.plan.name, endDate: subscription.endDate } : null,
        };
    }

    async getDefaultFreePlan() {
        // Récupérer le plan gratuit et sa durée 0 (car le gratuit a une durée 0)
        const freePlan = await prisma.adsPlan.findUnique({
            where: { slug: 'free' },
            include: { durations: { where: { duration: 0 } } }
        });
        if (!freePlan || freePlan.durations.length === 0) {
            console.warn('⚠️ Plan gratuit non trouvé, utilisation des valeurs par défaut');
            return {
                features: {
                    maxAds: 3,
                    publicQuota: 3,
                    premiumQuotas: {},
                    businessQuotas: {}
                }
            };
        }
        return { features: freePlan.durations[0].features };
    }

    async createSubscription(planId, duration, paymentMethod, userId) {
        // Vérifier que le plan existe et est actif
        const plan = await prisma.adsPlan.findUnique({
            where: { id: planId, isActive: true },
            include: { durations: true }
        });
        if (!plan) throw new Error('Plan non trouvé ou inactif');

        // Trouver la durée correspondante
        const durationData = plan.durations.find(d => d.duration === duration);
        if (!durationData) throw new Error('Durée non disponible pour ce plan');

        // Vérifier si l'utilisateur a déjà un abonnement actif
        const existingActive = await prisma.adsSubscription.findFirst({
            where: {
                userId,
                status: 'ACTIVE',
                endDate: { gt: new Date() }
            }
        });
        if (existingActive) {
            throw new Error('Vous avez déjà un abonnement actif');
        }

        // Calcul des dates
        const startDate = new Date();
        const endDate = new Date(startDate);
        endDate.setMonth(endDate.getMonth() + duration);

        // Créer l'abonnement avec statut PENDING (en attendant le paiement)
        const subscription = await prisma.adsSubscription.create({
            data: {
                userId,
                planId,
                duration,
                pricePaid: durationData.price,
                features: durationData.features,
                startDate,
                endDate,
                paymentMethod,
                paymentStatus: 'PENDING'
            }
        });

        // Créer une entrée dans AdsPayment pour suivre la transaction
        await prisma.adsPayment.create({
            data: {
                subscriptionId: subscription.id,
                amount: durationData.price,
                currency: 'XOF',
                status: 'PENDING',
                provider: paymentMethod
            }
        });

        // En mode développement, simuler un paiement réussi immédiatement
        if (process.env.NODE_ENV === 'development') {
            // Mettre à jour l'abonnement
            const updatedSubscription = await prisma.adsSubscription.update({
                where: { id: subscription.id },
                data: {
                    status: 'ACTIVE',
                    paymentStatus: 'COMPLETED'
                }
            });

            // Mettre à jour le paiement
            await prisma.adsPayment.updateMany({
                where: { subscriptionId: subscription.id },
                data: {
                    status: 'COMPLETED',
                    paidAt: new Date()
                }
            });

            // Mettre à jour le type d'utilisateur
            await prisma.user.update({
                where: { id: userId },
                data: {
                    type: 'PROFESSIONAL',
                    updatedAt: new Date()
                }
            });

            return {
                subscription: updatedSubscription,
                paymentUrl: null
            };
        }

        // Ici, selon le paymentMethod, appeler le service de paiement correspondant
        // pour générer une URL de paiement (ex: Orange Money, MTN, Wave, etc.)
        // On simule un exemple :
        let paymentUrl = null;
        if (paymentMethod === 'orange_money') {
            // Appel à l'API Orange Money pour créer une transaction
            // const result = await orangeMoneyService.createPayment(...);
            // paymentUrl = result.paymentUrl;
        } else if (paymentMethod === 'mtn_money') {
            // ...
        } else if (paymentMethod === 'wave') {
            // ...
        } else if (paymentMethod === 'card') {
            // ...
        }

        // Retourner l'abonnement et éventuellement l'URL de paiement
        return {
            subscription,
            paymentUrl // si disponible
        };
    }

    async getActiveSubscription(userId) {
        // La requête finale
        const now = new Date();

        const subscription = await prisma.adsSubscription.findFirst({
            where: {
                userId,
                status: 'ACTIVE',
                isActive: true,
                endDate: { gt: now }
            },
            include: { plan: { include: { durations: true } } },
            orderBy: { createdAt: 'desc' }
        });
        console.log('Résultat final:', subscription);

        if (!subscription) {
            throw new Error("Aucune souscription active")
        }
        return subscription;
    }

    async getComparisonData() {
        const plans = await prisma.adsPlan.findMany({
            where: { isActive: true },
            orderBy: { id: 'asc' }
        });

        // Récupérer toutes les catégories pour les quotas
        const categories = await prisma.adCategory.findMany({
            where: { level: 1 }, // Catégories principales
            include: {
                children: {
                    orderBy: { order: 'asc' }
                }
            },
            orderBy: { order: 'asc' }
        });

        // Construire la structure pour le tableau comparatif
        const comparisonData = {
            plans: plans.map(plan => ({
                id: plan.id,
                name: plan.name,
                slug: plan.slug,
                icon: plan.icon,
                isPopular: plan.isPopular,
                prices: plan.prices,
                durations: plan.durations
            })),
            categories: categories.map(cat => ({
                id: cat.id,
                name: cat.name,
                slug: cat.slug,
                tier: cat.tier,
                children: cat.children.map(subCat => ({
                    id: subCat.id,
                    name: subCat.name,
                    slug: subCat.slug,
                    tier: subCat.tier,
                    // Quotas par plan
                    quotas: plans.reduce((acc, plan) => {
                        acc[plan.slug] = this.getQuotaForPlan(subCat, plan.slug);
                        return acc;
                    })
                }))
            }))
        };

        return comparisonData;
    };
};

module.exports = new PlansService();