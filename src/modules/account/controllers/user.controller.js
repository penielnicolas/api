const { AppError } = require("../../../utils/app-error");
const { catchAsync } = require("../../../utils/catch-async");
const userService = require("../services/user.service");

class UserController {
    getUser = catchAsync(async (req, res, next) => {
        const { userId } = req.params;

        if (!userId) {
            return next(new AppError(
                "ID de l'utilisateur obligatoire",
                400
            ));
        };

        const user = await userService.getUser(userId);

        if (!user) {
            return next(new AppError(
                "Utilisateur introuvable",
                400
            ));
        }

        res.status(200).json({
            success: true,
            message: "Utilisateur trouvé",
            data: user
        });
    });

    saveUserAddress = catchAsync(async (req, res, next) => {
        const userId = req.user.id;

        const { type, street, city, country, label, isDefault = false } = req.body;

        console.log("req.body ", req.body);

        // ✅ Validation des champs obligatoires
        if (!type || !street || !city || !country) {
            return next(new AppError('Tous les champs sont obligatoires', 400));
        }

        // Vérifier que l'utilisateur existe
        const user = await userService.saveUserAddress(userId, { type, street, city, country, label, isDefault });

        res.status(200).json({
            success: true,
            message: user.message,
            data: user.data
        });
    });

    updateUserName = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { firstName, lastName } = req.body;

        // Validation des données
        if (!firstName || !lastName) {
            return next(new AppError('Le prénom et le nom sont obligatoires', 400));
        }

        if (firstName.trim().length < 2 || lastName.trim().length < 2) {
            return next(new AppError('Le prénom et le nom doivent contenir au moins 2 caractères', 400));
        }

        const updatedUser = await userService.updateUserName(userId, firstName.trim(), lastName.trim());

        res.status(200).json({
            success: true,
            message: 'Nom mis à jour avec succès',
            data: {
                user: updatedUser
            }
        });
    });

    updateUserEmail = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { email } = req.body;

        // Validation des données
        if (!email) {
            return next(new AppError('L\'email est obligatoire', 400));
        }

        // Validation du format email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return next(new AppError('Format d\'email invalide', 400));
        }

        // Vérifier que l'utilisateur existe
        const result = await userService.updateUserEmail(userId, email);

        res.status(200).json({
            success: true,
            message: 'Email mis à jour avec succès. Un email de vérification a été envoyé.',
            data: {
                user: result.updatedUser,
                email: {
                    email: result.updatedEmail.email,
                    verified: result.updatedEmail.verified,
                    types: result.updatedEmail.types
                }
            }
        });
    });

    updateUserPassword = catchAsync(async (req, res, next) => {
        const userId = req.user.id;
        const { password } = req.body;

        // Validation des données
        if (!password) {
            return next(new AppError('Le mot de passe est obligatoire', 400));
        }

        // Vérifier que l'utilisateur existe
        const updatedUser = await userService.updateUserPassword(userId, password);

        res.status(200).json({
            success: true,
            message: 'Mot de passe mis à jour avec succès',
            data: {
                user: updatedUser
            }
        });
    });

    userPreferences = catchAsync(async (req, res, next) => {
        const { userId } = req.params;
        // Vérifier que l'utilisateur accède à ses propres préférences
        if (req.user.id !== userId) {
            return next(new AppError("Accès non autorisé", 403));
        }

        const preferences = await userService.userPreferences(userId);
        res.status(200).json({
            success: true,
            data: preferences
        })
    });

    updateUserPreferences = catchAsync(async (req, res, next) => {
        const { userId } = req.params;
        const preferences = req.body;

        // Vérifier que l'utilisateur accède à ses propres préférences
        if (req.user.id !== userId) {
            return next(new AppError("Accès non autorisé", 403));
        }

        const updated = await userService.updateUserPreferences(userId, preferences);
        res.status(200).json({
            success: true,
            data: preferences
        })
    });

    subscribe = catchAsync(async (req, res, next) => {
        const subscription = req.body;
        if (!subscription || !subscription.endpoint || !subscription.keys) {
            return next(new AppError("Subscription invalide", 400));
        }
    
        await Push.addSubscription(subscription);
        res.status(200).json({ success: true, message: "Subscription enregistrée !" });
    });
    
    notify = catchAsync(async (req, res, next) => {
        const { title, body, url } = req.body;
    
        const payload = { title, body, url, icon: "/favicon.png" };
        await Push.sendNotification(payload);
    
        res.json({ message: "Notifications envoyées !" });
    });
};

module.exports = new UserController();