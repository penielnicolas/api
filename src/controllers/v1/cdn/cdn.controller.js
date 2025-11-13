const fs = require('fs');
const cdnService = require("../../../services/cdn.service");
const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");

exports.generateSignedUrl = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const { fileType, category } = req.body;

    const signedUrlData = cdnService.generateSignedUrl(
        userId,
        fileType,
        category
    );

    res.json({
        success: true,
        message: "URL signée générée",
        signedUrlData
    })
});

exports.upload = catchAsync(async (req, res, next) => {
    const file = req.file;
    const userId = req.user.id;
    const { category } = req.body;

    if (!file) {
        return next(new AppError('Aucun fichier fourni', 400));
    }

    // Upload vers CDN
    const uploadResult = await cdnService.uploadToCdn(
        req.file.buffer,
        req.file.originalname,
        userId,
        category
    );

    // Sauvegarder la référence
    const fileRecord = await cdnService.saveFileReference({
        userId: userId,
        originalName: req.file.originalname,
        cdnUrl: uploadResult.url,
        fileKey: uploadResult.key,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        category: category
    });

    // Nettoyer le fichier temporaire
    fs.unlinkSync(req.file.path);

    const uploadedFile = {
        fileId: fileRecord.id,
        url: uploadResult.url,
        key: uploadResult.key,
        size: req.file.size
    }

    res.json({
        success: true,
        file: uploadedFile,
        message: 'Fichier uploadé avec succès'
    });
});

exports.getFileKey = catchAsync(async (req, res, next) => {
    const { fileKey } = req.params;

    const files = await cdnService.getCdnUrls(fileKey);

    if (files.length === 0) {
        return next(new AppError('Fichier non trouvé', 404));
    }

    res.json({
        success: true,
        file: files[0],
        message: "Fichier récupéré"
    });
});


exports.deleteFileByKey = catchAsync(async (req, res, next) => {
    const { fileKey } = req.params;
    const userId = req.user.id;

    await cdnService.deleteFile(fileKey, userId);
    res.json({
        success: true,
        message: "Fichier supprimé avec succès"
    });
});

exports.getStorageUsage = catchAsync(async (req, res, next) => {
    const userId = req.user.id;
    const usage = await cdnService.getUserStorageUsage(userId);

    const storage = {
        usedBytes: usage,
        usedMB: Math.round(usage / (1024 * 1024) * 100) / 100,
        limitMB: 1000, // 1GB par défaut
        remainingMB: 1000 - Math.round(usage / (1024 * 1024) * 100) / 100
    }
    res.json({
        success: true,
        storage: storage,
        message: "User de stockage récupéré"
    });
});