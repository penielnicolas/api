const fs = require('fs');
const path = require('path');
const { prisma } = require("../../../config/database");

const FORMS_PATH = path.join(
    __dirname,
    "../schemas/forms"
);

class ProductsService {
    async createDraft({ userId, product }) {
        const store = await prisma.marketStore.findUnique({
            where: { ownerId: userId }
        });

        if (!store) {
            throw new Error("Boutique introuvable");
        }

        if (!store.categories.includes(product.category)) {
            throw new Error("Catégorie non autorisée");
        }

        return prisma.product.create({
            data: {
                storeId: store.id,
                ...product,
                status: "DRAFT"
            }
        });
    };

    loadSchema(name) {
        const filePath = path.join(FORMS_PATH, `${name}.json`);

        if (!fs.existsSync(filePath)) {
            throw new Error(`Form schema ${name} introuvable`);
        }

        return JSON.parse(fs.readFileSync(filePath, "utf-8"));
    }

    async getFormByCategory(userId, category) {
        // 1️⃣ Vérifier que l'utilisateur a une boutique
        const store = await prisma.marketStore.findUnique({
            where: { ownerId: userId }
        });

        if (!store) {
            throw new Error("Vous devez créer une boutique");
        }

        // 2️⃣ Vérifier que la catégorie est autorisée
        if (!store.categories.includes(category)) {
            throw new Error("Catégorie non autorisée");
        }

        // 3️⃣ Charger le schéma de formulaire pour la catégorie
        const categorySchema = this.loadSchema(`categories/${category}`);

        let steps = [];

        // for (const base of categorySchema.extends) {
        //     const baseSchema = this.loadSchema(base);

        //     steps.push({
        //         step: baseSchema.group,
        //         title: baseSchema.title,
        //         fields: baseSchema.fields
        //     });
        // }

        if (categorySchema.groups?.length) {
            steps.push({
                step: "category-specific",
                title: categorySchema.title || "Détails",
                fields: categorySchema.groups.flatMap(g => g.fields) // Aplatir les champs de tous les groupes
            });
        }

        return {
            category,
            steps
        };
    };
};

module.exports = new ProductsService();