const ejs = require('ejs');
const path = require('path');
const { sendEmail } = require('../../../utils/mailer');
const { prisma } = require('../../../config/database');

class EmailService {
    // Envoi de l’email de vérification
    async sendVerification(user, email, token, expiry) {
        const templatePath = path.join(
            __dirname,
            "../../../templates/verify-email.ejs"
        );

        const expiryFormatted = new Date(expiry).toLocaleDateString('fr-FR', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

        // Construire l'URL de vérification
        const verificationUrl = `${process.env.AUTH_SERVICE_URL}/verify-email?token=${token}&email=${encodeURIComponent(email)}`;

        // Rendu EJS → HTML
        const html = await ejs.renderFile(templatePath, {
            firstName: user.firstName,
            lastName: user.lastName,
            email,
            verificationUrl,
            expiry: expiryFormatted,
            year: new Date().getFullYear(),
        });

        await sendEmail({
            from: `"AdsCity Security" <${process.env.SMTP_MAIL}>`,
            email,
            subject: "Vérifiez votre adresse email - AdsCity",
            html: html,
        });
    }

    // Envoi de l'email de réinitialisation de mot de passe
    async sendResetPassword(user, token) {
        const resetUrl = `${process.env.AUTH_URL || "http://localhost:3001"
            }/reset-password/${token}`;

        const templatePath = path.join(
            __dirname,
            "../templates/reset-password.ejs"
        );

        const expirationDelay = 1; // en heure

        // Rendu EJS → HTML
        const html = await ejs.renderFile(templatePath, {
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            resetUrl,
            expirationTime: expirationDelay,
            year: new Date().getFullYear(),
        });

        await sendEmail({
            email: user.email,
            subject: 'Réinitialisation de votre mot de passe - AdsCity',
            html: html
        });
    }

    // Envoi de l'email d'activités suspectes
    static async sendSecurityAlert(user, securityData) {
        const templatePath = path.join(
            __dirname,
            "../templates/security-alert.ejs"
        );

        // Préparer les données pour le template
        const templateData = {
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            securityData: securityData,
            appUrl: process.env.APP_URL || 'https://account.adscity.net',
            year: new Date().getFullYear(),
        };

        // Rendu EJS → HTML
        const html = await ejs.renderFile(templatePath, templateData);

        // Déterminer le sujet en fonction du type d'alerte
        const subject = securityData.newDevice
            ? '🔒 Nouvelle connexion détectée sur votre compte AdsCity'
            : '⚠️ Activité suspecte détectée sur votre compte AdsCity';

        await sendEmail({
            from: `"AdsCity Security" <${process.env.SMTP_MAIL}>`,
            email: user.email,
            subject: subject,
            html: html,
        });

        // Log de l'email envoyé
        console.log(`📧 Email d'alerte sécurité envoyé à ${user.email}`, {
            userId: user.id,
            newDevice: securityData.newDevice,
            alertsCount: securityData.alerts?.length || 0
        });
    }

    // Envoi de l'email de mot de passe modifié
    async sendPasswordChangedEmail(user) { }

    async sendOtpToEmail(user, code) {
        const templatePath = path.join(
            __dirname,
            "../templates/send-otp-to-email.ejs"
        );

        // Rendu EJS → HTML
        const html = await ejs.renderFile(templatePath, {
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            code,
            year: new Date().getFullYear(),
        });

        await sendEmail({
            from: `"AdsCity Security" <${process.env.SMTP_MAIL}>`,
            email: user.email,
            subject: "Vérifiez votre adresse email - AdsCity",
            html: html,
        });
    }

    async sendVerificationToken(user, email, token) {
        const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 heures

        // Construire l'URL de vérification
        const verificationUrl = `${process.env.AUTH_SERVICE_URL}/email-verification?token=${token}&email=${encodeURIComponent(email)}`;

        const templatePath = path.join(
            __dirname,
            "../../../templates/verify-email-with-token.ejs"
        );

        // Rendu EJS → HTML
        const html = await ejs.renderFile(templatePath, {
            firstName: user.firstName,
            lastName: user.lastName,
            email: email,
            verificationUrl: verificationUrl,
            verificationToken: token,
            expiresAt: expiresAt.toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            }),
            year: new Date().getFullYear(),
        });

        try {
            await sendEmail({
                from: `"AdsCity Security" <${process.env.SMTP_MAIL}>`,
                email: email,
                subject: "Vérifiez votre adresse email - AdsCity",
                html: html,
            });
        } catch (error) {
            console.error("Échec envoi email, suppression du token", error);
            // Optionnel : supprimer le token ou le marquer comme échoué
            throw error;
        }

        // Stocker le token dans la base de données
        await prisma.verificationToken.create({
            data: {
                identifier: email,
                token,
                expires: expiresAt,
                type: 'EMAIL_VERIFICATION'
            }
        });
    };

    async sendResetPasswordEmail(user, token) { };
};

module.exports = new EmailService();