const fs = require('fs');
const { AppError } = require("../../utils/app-error");
const { catchAsync } = require("../../utils/catch-async");
const uploadsService = require('./uploads.service');

class UploadsController {
    uploadStoreAvatar = catchAsync(async (req, res, next) => {
        if (!req.file) {
            return next(new AppError("Fichier manquant", 400));
        }

        const data = await uploadsService.uploadStoreAvatar(req.file);

        fs.unlink(req.file.path, () => { }); // nettoyage

        return res.json({
            success: true,
            data
        });
    });

    uploadKyc = catchAsync(async (req, res, next) => {
        if (!req.file) {
            return next(new AppError("Fichier manquant", 400));
        }

        const data = await uploadsService.uploadKyc(req.file);

        fs.unlink(req.file.path, () => { });

        return res.json({
            success: true,
            data
        });
    });

    uploadFile = catchAsync(async (req, res, next) => {
        if (!req.file) {
            return next(new AppError("Fichier manquant", 400));
        }

        const data = await uploadsService.uploadFile(req.file);

        fs.unlink(req.file.path, () => { });

        return res.json({
            success: true,
            data
        });
    });
};

module.exports = new UploadsController();