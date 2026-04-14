const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const categoryService = require("../services/category.service");

class CategoryController {
    getCategories = catchAsync(async (req, res) => {
        const result = await categoryService.getCategories(req);

        if (!result.success) {
            return next(new AppError('Aucune donnée trouvée', 400));
        }

        res.json({
            success: true,
            message: "Catégories collectées",
            data: result.data,
            children: result.children,
            catsCount: result.catsCount,
            subcatsCount: result.subcatsCount
        });
    });

    getCategoryFields = catchAsync(async (req, res) => {
        const { id } = req.params;

        const result = await categoryService.getCategoryFields(id);

        if (!result.success) {
            return next(new AppError('Aucune donnée trouvée', 400));
        }

        res.json({ success: true, data: result.data });
    });

    getCategoryBySlug = catchAsync(async (req, res, next) => {
        const { slug } = req.params;

        const result = await categoryService.getCategoryBySlug(slug);

        if (!result.success) {
            return next(new AppError('Aucune donnée trouvée', 400));
        }

        res.status(200).json({
            success: true,
            message: 'Catégorie récupérée avec succès',
            data: result.category
        });
    });

    getSubcategoryBySlug = catchAsync(async (req, res) => {
        const { subcategory } = req.params;

        const result = await categoryService.getSubcategoryBySlug(subcategory, req);

        if (!result.success) {
            return next(new AppError("Aucune donnée trouvée", 400));
        }

        res.json({
            success: true,
            message: 'Sous-catégorie récupérée avec succès',
            data: result.data,
        });
    });

    getSubcategoryById = catchAsync(async (req, res) => {
        const { categoryId, subcategoryId } = req.params;
        const { lang = 'fr' } = req.query;

        const categoriesData = await CategoryService.loadCategories();

        const category = categoriesData.categories.find(
            cat => cat.categoryId === parseInt(categoryId)
        );

        const subcategory = category.container.find(
            subcat => subcat.sousCategoryId === parseInt(subcategoryId)
        );

        if (!subcategory) {
            return next(new AppError('Sous-catégorie non trouvée', 404));
        }

        const result = {
            id: subcategory.id,
            sousCategoryId: subcategory.sousCategoryId,
            sousCategoryName: subcategory.sousCategoryName,
            sousCategoryTitle: subcategory.sousCategoryTitles[lang] || subcategory.sousCategoryTitles.fr,
            sousCategoryTitles: subcategory.sousCategoryTitles,
            sousContainer: subcategory.sousContainer,
            parentCategory: {
                categoryId: category.categoryId,
                categoryName: category.categoryName,
                categoryTitle: category.categoryTitles[lang] || category.categoryTitles.fr
            }
        };

        res.json({
            success: true,
            message: 'Sous-catégorie récupérée avec succès',
            data: result
        });
    });

    getCategoryByImageName = catchAsync(async (req, res, next) => {
        const { imageName } = req.params;

        // Validation du nom de fichier pour éviter les attaques de traversée de répertoire
        if (!imageName || imageName.includes('..') || imageName.includes('/')) {
            return next(new AppError('Nom de fichier invalide', 400));
        }

        const result = await categoryService.getCategoryByImageName(imageName, res);

        if (!result.success) {
            return next(new AppError('Echec de chargement', 400));
        }

        // Envoyer le fichier
        res.sendFile(result.image);
    });

    getCategoryAndSubcategoryNames = catchAsync(async (req, res, next) => {
        const { categoryId, subcategorySlug } = req.params;

        if (!categoryId || !subcategorySlug) {
            return next(new AppError('Slug de catégorie et sous-catégorie requis', 400));
        }

        const result = await categoryService.getCategoryAndSubcategoryNames(categoryId, subcategorySlug);

        if (!result.success) {
            return next(new AppError('Aucune donnée trouvée', 400));
        }

        res.json({
            success: true,
            data: {
                category: result.category,
                subcategory: result.subcategory
            },
            message: "Noms de catégorie récupérés avec succès"
        });
    });
};

module.exports = new CategoryController();