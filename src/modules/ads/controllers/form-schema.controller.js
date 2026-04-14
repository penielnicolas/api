const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const formSchemaService = require("../services/form-schema.service");

class FormSchemaController {
    getFieldsBySlug = catchAsync(async (req, res, next) => {
        const { slug } = req.params;

        if (!slug) return next(new AppError('Le paramètre "slug" est requis', 400));

        const formSchema = await formSchemaService.getFieldsBySlug(slug);

        res.status(200).json({
            success: true,
            fields: formSchema
        });
    });
};

module.exports = new FormSchemaController();