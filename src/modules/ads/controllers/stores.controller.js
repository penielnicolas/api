const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const storesService = require("../services/stores.service");

class StoresController {
    getStores = catchAsync(async (req, res, next) => {
        const stores = await storesService.getStores();

        res.status(201).json({
            success: true,
            data: stores
        });
    });
    getStoreBySlug = catchAsync(async (req, res, next) => {
        const { slug } = req.params;
        const store = await storesService.getStoreBySlug(slug);

        res.status(201).json({
            success: true,
            data: store
        });
    });

    create = catchAsync(async (req, res, next) => {
        const userId = req.user.id;

        const { name, slug, description, categories } = req.body;
        const logo = req.files?.logo?.[0];
        const banner = req.files?.banner?.[0];

        // Validation
        if (!name || !description || !categories) {
            return next(new AppError('Nom, description et catégories sont requis', 400));
        }
        if (!logo) {
            return next(new AppError('Le logo est obligatoire', 400));
        }

        let parsedCategories;
        try {
            parsedCategories = JSON.parse(categories);
        } catch {
            return next(new AppError('Format des catégories invalide', 400));
        }

        const result = await storesService.create({
            userId,
            name,
            slug,
            description,
            categories: parsedCategories,
            logo,
            banner
        });

        res.status(201).json({
            success: true,
            data: result
        });
    });

    follow = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { storeId } = req.body;
        if (!storeId) return next(new AppError('storeId manquant', 400));
        const result = await storesService.follow(userId, storeId);
        res.json({ success: true, data: result });

        setImmediate(() => {
            feedEventService.logEvent({
                userId: userId,
                type: 'FOLLOW',
                sellerId: storeId,
                source: 'profile',
            }).catch(() => { })
        })
    });

    checkHasUserStore = catchAsync(async (req, res, next) => {
        const userId = req.user.id;

        const store = await storesService.checkHasUserStore(userId);

        res.status(201).json({
            success: true,
            data: !!store
        });
    });

    getUserStore = catchAsync(async (req, res, next) => {
        const userId = req.user.id;

        const store = await storesService.getUserStore(userId);

        res.status(201).json({
            success: true,
            data: store
        });
    });
};

module.exports = new StoresController();