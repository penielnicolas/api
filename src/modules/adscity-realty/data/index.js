const categories = [
    {
        name: 'Immobilier neuf',
        slug: 'new-real-estate',
        image: 'new-real-estate.png',
        children: [
            { name: 'Programmes immobiliers', slug: 'new-programs' },
            { name: 'Appartements neufs', slug: 'new-apartments' },
            { name: 'Villas / Maisons neuves', slug: 'new-villas' }
        ]
    },

    {
        name: 'Vente immobilière',
        slug: 'real-estate-sale',
        image: 'real-estate-sale.png',
        children: [
            { name: 'Appartement', slug: 'apartment-sale' },
            { name: 'Villa / Maison', slug: 'house-sale' },
            { name: 'Studio', slug: 'studio-sale' },
            { name: 'Chambre', slug: 'room-sale' }, // rare mais existe (cours communes)
            { name: 'Terrain', slug: 'land-sale' },
            { name: 'Immeuble', slug: 'building-sale' },
            { name: 'Bureaux', slug: 'office-sale' },
            { name: 'Magasin / Boutique', slug: 'shop-sale' },
            { name: 'Entrepôt', slug: 'warehouse-sale' }
        ]
    },

    {
        name: 'Location immobilière',
        slug: 'real-estate-rental',
        image: 'real-estate-rental.png',
        children: [
            { name: 'Chambre', slug: 'room-rental' },
            { name: 'Studio', slug: 'studio-rental' },
            { name: 'Appartement', slug: 'apartment-rental' },
            { name: 'Villa / Maison', slug: 'house-rental' },
            { name: 'Bureaux', slug: 'office-rental' },
            { name: 'Magasin / Boutique', slug: 'shop-rental' },
            { name: 'Entrepôt', slug: 'warehouse-rental' }
        ]
    }
];

module.exports = categories;
