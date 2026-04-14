const { prisma } = require("../../../config/database");

class SubscriptionService {
    // Plans
    async getPlans() {
        const rawPlans = await prisma.plan.findMany({
            where: { isActive: true },
            orderBy: { category: "asc" }
        });

        const grouped = {};

        rawPlans.forEach(plan => {
            if (!grouped[plan.category]) {
                grouped[plan.category] = [];
            }
            grouped[plan.category].push({
                ID: plan.id,
                TIER: plan.tier,
                PRICES: plan.prices,
                FEATURES: plan.features
            });
        });

        return Object.keys(grouped).map(cat => ({
            CATEGORY: cat,
            PLANS: grouped[cat]
        }));
    };
    async getPlanId(planId) { };

    // Souscription / gestion
    async subscribe(userId, { planId, paymentMethod, coupon }) { };
    async confirm() { };
    async cancel() { };
    
    async my(userId) { 
        return await prisma.planSubscription.findUnique({
            where: { userId: userId, status: 'ACTIVE' }
        });
    };

};

module.exports = new SubscriptionService();