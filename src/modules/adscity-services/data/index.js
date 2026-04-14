const CATALOG = [
    // 🧴 Beauté
    {
        name: 'Beauté & Bien-être',
        slug: 'beaute-bien-etre',
        icon: 'scissors',
        services: [
            { name: 'Coiffure femme', slug: 'coiffure-femme', isPopular: true },
            { name: 'Coiffure homme / barbier', slug: 'barbier', isPopular: true },
            { name: 'Maquillage', slug: 'maquillage' },
            { name: 'Pose de perruques & tresses', slug: 'tresses-perruques', isPopular: true },
            { name: 'Soins visage & corps', slug: 'soins-corps' },
            { name: 'Manucure & pédicure', slug: 'manucure-pedicure' },
            { name: 'Massage à domicile', slug: 'massage-domicile' },
        ]
    },

    // 📚 Répétiteurs & Maître de maison
    {
        name: 'Éducation & Encadrement',
        slug: 'education-encadrement',
        icon: 'book',
        services: [
            { name: 'Répétiteur primaire', slug: 'repetiteur-primaire', isPopular: true },
            { name: 'Répétiteur collège / lycée', slug: 'repetiteur-secondaire', isPopular: true },
            { name: 'Cours à domicile', slug: 'cours-domicile' },
            { name: 'Aide aux devoirs', slug: 'aide-devoirs' },
            { name: 'Encadrement scolaire', slug: 'encadrement-scolaire' },
        ]
    },

    // 🔧 Dépannage & Réparations
    {
        name: 'Dépannage & Réparations',
        slug: 'depannage-reparations',
        icon: 'tool',
        services: [
            { name: 'Plomberie', slug: 'plomberie', isPopular: true, },
            { name: 'Électricité', slug: 'electricite', isPopular: true, },
            { name: 'Réparation de climatiseur', slug: 'reparation-climatisation', },
            { name: 'Réparation de réfrigérateur & congélateur', slug: 'reparation-refrigerateur', },
            { name: 'Réparation lave-linge', slug: 'reparation-lave-linge', },
            { name: 'Réparation téléviseur & appareils électroniques', slug: 'reparation-tv-electronique', },
            { name: 'Serrurerie', slug: 'serrurerie', }
        ],
    },

    // 🧹 Nettoyage & Entretien
    {
        name: 'Nettoyage & Entretien',
        slug: 'nettoyage-entretien',
        icon: 'broom',
        services: [
            { name: 'Ménage à domicile', slug: 'menage-domicile', isPopular: true },
            { name: 'Nettoyage fin de chantier', slug: 'nettoyage-fin-chantier' },
            { name: 'Nettoyage de bureaux et commerces', slug: 'nettoyage-bureaux-commerces' },
            { name: 'Nettoyage de canapés & fauteuils', slug: 'nettoyage-canapes-fauteuils', isPopular: true },
            { name: 'Nettoyage de tapis & moquettes', slug: 'nettoyage-tapis-moquettes' },
            { name: 'Nettoyage de climatiseurs', slug: 'nettoyage-climatiseurs' },
            { name: 'Nettoyage de vitres', slug: 'nettoyage-vitres' },
            { name: 'Service de repassage', slug: 'repassage' },
        ],
    },

    // 🏗️ Travaux & Aménagement
    {
        name: 'Travaux & Aménagement',
        slug: 'travaux-amenagement',
        icon: 'hammer',
        services: [
            { name: 'Maçonnerie (petits travaux)', slug: 'maconnerie-petits-travaux' },
            { name: 'Peinture intérieure & extérieure', slug: 'peinture-interieure-exterieure', isPopular: true },
            { name: 'Carrelage', slug: 'carrelage' },
            { name: 'Plâtrerie & faux plafond', slug: 'platrerie-faux-plafond' },
            { name: 'Menuiserie bois', slug: 'menuiserie-bois' },
            { name: 'Menuiserie aluminium (fenêtres, portes)', slug: 'menuiserie-aluminium' },
            { name: 'Pose de rideaux & stores', slug: 'pose-rideaux-stores' },
            { name: 'Installation d’étagères et meubles', slug: 'installation-etageres-meubles' },
        ],
    },

    // 🌿 Services extérieurs
    {
        name: 'Services extérieurs',
        slug: 'services-exterieurs',
        icon: 'leaf',
        services: [
            { name: 'Jardinage & entretien d’espaces verts', slug: 'jardinage-entretien-espaces-verts' },
            { name: 'Taille de haies', slug: 'taille-haies' },
            { name: 'Désherbage', slug: 'desherbage' },
            { name: 'Nettoyage de cour', slug: 'nettoyage-cour' },
            { name: 'Évacuation des déchets', slug: 'evacuation-dechets' },
            { name: 'Désinsectisation', slug: 'desinsectisation', isPopular: true },
            { name: 'Dératisation & désinfection', slug: 'deratisation-desinfection' },
        ],
    },

    // 🚚 Déménagement & Logistique
    {
        name: 'Déménagement & Logistique',
        slug: 'demenagement-logistique',
        icon: 'truck',
        services: [
            { name: 'Déménagement local', slug: 'demenagement-local', isPopular: true },
            { name: 'Aide au déménagement (main-d’œuvre)', slug: 'aide-demenagement' },
            { name: 'Transport de meubles', slug: 'transport-meubles' },
            { name: 'Livraison de colis volumineux', slug: 'livraison-colis-volumineux' },
            { name: 'Location de camion avec chauffeur', slug: 'location-camion-chauffeur' },
        ],
    },

    // 🧑‍🔧 Services techniques spécialisés
    {
        name: 'Services techniques spécialisés',
        slug: 'services-techniques-specialises',
        icon: 'settings',
        services: [
            { name: 'Installation caméra de surveillance', slug: 'installation-camera-surveillance', isPopular: true },
            { name: 'Installation parabole & décodeur', slug: 'installation-parabole-decodeur' },
            { name: 'Installation réseau Internet & Wi-Fi', slug: 'installation-reseau-wifi' },
            { name: 'Maintenance informatique', slug: 'maintenance-informatique' },
            { name: 'Réparation ordinateurs & imprimantes', slug: 'reparation-ordinateurs-imprimantes' },
        ],
    },

    // 🚗 Réparation automobile
    {
        name: 'Services automobiles',
        slug: 'services-automobiles',
        icon: 'car',
        services: [
            { name: 'Mécanique auto', slug: 'mecanique-auto', isPopular: true },
            { name: 'Dépannage auto', slug: 'depannage-auto', isPopular: true },
            { name: 'Électricité auto', slug: 'electricite-auto' },
            { name: 'Vidange & entretien', slug: 'vidange-entretien' },
            { name: 'Remorquage', slug: 'remorquage' },
            { name: 'Diagnostic auto', slug: 'diagnostic-auto' },
        ]
    },

    // A élargir progressivement vers

    // ⚖️ Avocats & Juristes
    // {
    //     name: 'Services juridiques',
    //     slug: 'services-juridiques',
    //     icon: 'scale',
    //     services: [
    //         { name: 'Consultation juridique', slug: 'consultation-juridique' },
    //         { name: 'Rédaction de documents', slug: 'redaction-documents' },
    //         { name: 'Assistance administrative', slug: 'assistance-administrative' },
    //         { name: 'Droit du travail', slug: 'droit-travail' },
    //         { name: 'Droit immobilier', slug: 'droit-immobilier' },
    //     ]
    // },

    // 🐶 Services pour animaux de compagnie
    // {
    //     name: 'Animaux de compagnie',
    //     slug: 'animaux-compagnie',
    //     icon: 'paw',
    //     services: [
    //         { name: 'Garde d’animaux', slug: 'garde-animaux' },
    //         { name: 'Promenade de chiens', slug: 'promenade-chiens' },
    //         { name: 'Toilettage', slug: 'toilettage-animaux' },
    //         { name: 'Transport vétérinaire', slug: 'transport-veterinaire' },
    //     ]
    // },

    // 🏢 Services professionnels (B2B)
    // {
    //     name: 'Services professionnels',
    //     slug: 'services-professionnels',
    //     icon: 'building',
    //     services: [
    //         { name: 'Nettoyage de bureaux', slug: 'nettoyage-bureaux', isPopular: true },
    //         { name: 'Maintenance bâtiments', slug: 'maintenance-batiments' },
    //         { name: 'Entretien climatisation entreprise', slug: 'entretien-climatisation-entreprise' },
    //         { name: 'Sécurité & surveillance', slug: 'securite-surveillance' },
    //         { name: 'Maintenance électrique industrielle légère', slug: 'maintenance-electrique-industrielle-legere' },
    //     ],
    // },
];

module.exports = CATALOG;