const formatPlanForDisplay = (plan, duration) => {
    const prices = plan.prices;
    const durations = plan.durations;

    // Vérifier si la durée sélectionnée est disponible
    const availableDuration = durations.includes(duration)
        ? duration
        : durations[0] || 1;

    const price = prices[availableDuration] || 0;
    const monthlyPrice = prices[1] || 0;

    // Calculer les économies si durée > 1 mois
    let savings = 0;
    let savingsPercentage = 0;

    if (availableDuration > 1 && monthlyPrice > 0) {
        const totalWithoutDiscount = monthlyPrice * availableDuration;
        savings = totalWithoutDiscount - price;
        savingsPercentage = Math.round((savings / totalWithoutDiscount) * 100);
    }

    // Formater les fonctionnalités depuis le JSON
    const features = plan.features;

    return {
        id: plan.id,
        name: plan.name,
        slug: plan.slug,
        description: plan.description,
        icon: plan.icon,
        isPopular: plan.isPopular,

        // Informations de prix
        pricing: {
            monthly: monthlyPrice,
            current: price,
            duration: availableDuration,
            savings,
            savingsPercentage,
            pricePerMonth: availableDuration > 1 ? Math.round(price / availableDuration) : price
        },

        // Durées disponibles
        availableDurations: durations.map(d => ({
            months: d,
            price: prices[d] || 0,
            savings: d > 1 && monthlyPrice > 0
                ? (monthlyPrice * d) - (prices[d] || 0)
                : 0
        })),

        // Fonctionnalités formatées
        features: {
            // Quotas généraux
            publicQuota: features.publicQuota,
            totalQuota: features.totalQuota,

            // Quotas premium par catégorie
            premiumQuotas: features.premiumQuotas || {},
            businessQuotas: features.businessQuotas || {},

            // Fonctionnalités de base
            photosPerAd: features.photosPerAd,
            video: features.video,
            badge: features.badge,
            stats: features.stats,
            boostsPerDay: features.boostsPerDay,
            support: features.support,

            // Fonctionnalités avancées
            apiAccess: features.apiAccess || false,
            customBranding: features.customBranding || false,
            multipleUsers: features.multipleUsers || false,
            dedicatedAccountManager: features.dedicatedAccountManager || false
        }
    };
}

const calculateSavings = (monthlyPrice, durationPrice, duration) => {
    if (duration <= 1) return 0;
    const totalWithoutDiscount = monthlyPrice * duration;
    return totalWithoutDiscount - durationPrice;
};

module.exports = {
    formatPlanForDisplay,
    calculateSavings
}