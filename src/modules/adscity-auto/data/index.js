const VEHICLE_CATEGORIES = [
    { name: 'Voitures', slug: 'cars', children: [] },
    {
        name: 'Motos', slug: 'motorcycles', children: [
            { name: 'Motos', slug: 'motos' },
            { name: 'Scooters', slug: 'scooters' },
            { name: 'VTT & Quads', slug: 'vtt' },
            { name: 'Autres deux-roues', slug: 'autre-2roues' },
        ]
    },
    {
        name: 'Camions', slug: 'trucks', children: [
            { name: 'Tracteurs routiers', slug: 'tracteur' },
            { name: 'Bus & Cars', slug: 'bus' },
            { name: 'Remorques', slug: 'remorque' },
            { name: 'Chargeuses', slug: 'chargeuse' },
            { name: 'Camions-grues', slug: 'grue' },
            { name: 'Excavatrices', slug: 'excavatrice' },
            { name: 'Bulldozers', slug: 'bulldozer' },
        ]
    },
];

const POPULAR_BRANDS_CI = [
    { name: 'Toyota', country: 'JP', isPopular: true, sortOrder: 1 },
    { name: 'Mercedes-Benz', country: 'DE', isPopular: true, sortOrder: 2 },
    { name: 'Peugeot', country: 'FR', isPopular: true, sortOrder: 3 },
    { name: 'Renault', country: 'FR', isPopular: true, sortOrder: 4 },
    { name: 'Hyundai', country: 'KR', isPopular: true, sortOrder: 5 },
    { name: 'Kia', country: 'KR', isPopular: true, sortOrder: 6 },
    { name: 'Ford', country: 'US', isPopular: true, sortOrder: 7 },
    { name: 'Nissan', country: 'JP', isPopular: true, sortOrder: 8 },
    { name: 'Mitsubishi', country: 'JP', isPopular: false, sortOrder: 9 },
    { name: 'BMW', country: 'DE', isPopular: false, sortOrder: 10 },
    { name: 'Audi', country: 'DE', isPopular: false, sortOrder: 11 },
    { name: 'Volkswagen', country: 'DE', isPopular: false, sortOrder: 12 },
    { name: 'Suzuki', country: 'JP', isPopular: false, sortOrder: 13 },
    { name: 'Honda', country: 'JP', isPopular: false, sortOrder: 14 },
    { name: 'Chevrolet', country: 'US', isPopular: false, sortOrder: 15 },
    { name: 'Land Rover', country: 'GB', isPopular: false, sortOrder: 16 }
];

const TOYOTA_MODELS = [
    { name: 'Land Cruiser', bodyType: 'SUV', segment: 'SUV' },
    { name: 'Hilux', bodyType: 'Pickup', segment: 'Pickup' },
    { name: 'RAV4', bodyType: 'SUV', segment: 'SUV' },
    { name: 'Corolla', bodyType: 'Berline', segment: 'C' },
    { name: 'Camry', bodyType: 'Berline', segment: 'D' },
    { name: 'Prado', bodyType: 'SUV', segment: 'SUV' },
    { name: 'Fortuner', bodyType: 'SUV', segment: 'SUV' },
    { name: 'Yaris', bodyType: 'Berline', segment: 'B' },
    { name: 'Hiace', bodyType: 'Utilitaire', segment: 'Van' },
    { name: '4Runner', bodyType: 'SUV', segment: 'SUV' }
];

const TOYOTA_GENERATIONS = {
    'Land Cruiser': [
        { name: 'J70 (1984-2007)', startYear: 1984, endYear: 2007, codeName: 'J70' },
        { name: 'J100 (1998-2007)', startYear: 1998, endYear: 2007, codeName: 'J100' },
        { name: 'J200 (2007-2021)', startYear: 2007, endYear: 2021, codeName: 'J200' },
        { name: 'J300 (2021-)', startYear: 2021, endYear: null, codeName: 'J300' }
    ],
    'RAV4': [
        { name: 'XA10 (1994-2000)', startYear: 1994, endYear: 2000, codeName: 'XA10' },
        { name: 'XA20 (2000-2005)', startYear: 2000, endYear: 2005, codeName: 'XA20' },
        { name: 'XA30 (2005-2012)', startYear: 2005, endYear: 2012, codeName: 'XA30' },
        { name: 'XA40 (2012-2018)', startYear: 2012, endYear: 2018, codeName: 'XA40' },
        { name: 'XA50 (2018-2022)', startYear: 2018, endYear: 2022, codeName: 'XA50' },
        { name: 'XA60 (2022-)', startYear: 2022, endYear: null, codeName: 'XA60' }
    ],
    'Corolla': [
        { name: 'E210 (2018-)', startYear: 2018, endYear: null, codeName: 'E210' },
        { name: 'E170 (2013-2018)', startYear: 2013, endYear: 2018, codeName: 'E170' },
        { name: 'E140 (2006-2013)', startYear: 2006, endYear: 2013, codeName: 'E140' }
    ]
};

const TRIMS = ['GLI', 'Limited', 'VX', 'EX', 'SX', 'LX', 'Sport', 'Premium', 'Luxury', 'Base'];

module.exports = { 
    VEHICLE_CATEGORIES,
    POPULAR_BRANDS_CI,
    TOYOTA_GENERATIONS,
    TOYOTA_MODELS,
    TRIMS
 };