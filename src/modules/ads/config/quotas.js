const DEFAULT_LIMITS = {
    'auto': { limit: 1, description: 'Véhicules' },
    'real-estate': { limit: 1, description: 'Immobilier' },
    // Pour les autres catégories, on appliquera 'other' par défaut
    'other': { limit: 3, description: 'Autres catégories' }
};

module.exports = DEFAULT_LIMITS;