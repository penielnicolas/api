const path = require('path');
const fs = require('fs');

class FormsService {
    async getForm(postType, realEstateType) {
        try {
            const basePath = path.join(
                __dirname,
                "../data/forms"
            );

            // 1️⃣ Charger la config principale (sale.json, long-term-location.json…)
            const configPath = path.join(basePath, `${postType}.json`);

            if (!fs.existsSync(configPath)) {
                throw new Error(`Type d'annonce invalide: ${postType}`);
            }

            const config = JSON.parse(
                await fs.promises.readFile(configPath, "utf-8")
            );

            // 2️⃣ Récupérer les modules pour le type de bien
            const moduleKeys = config[realEstateType];

            if (!moduleKeys) {
                throw new Error(
                    `Type de bien non supporté: ${realEstateType}`,
                );
            }

            // 3️⃣ Charger les modules
            const modules = await Promise.all(
                moduleKeys.map(async (key) => {
                    const modulePath = path.join(
                        basePath,
                        "modules",
                        `${key}.json`
                    );

                    if (!fs.existsSync(modulePath)) {
                        throw new Error(
                            `Module manquant: ${key}`,
                        );
                    }

                    const moduleData = JSON.parse(
                        await fs.promises.readFile(modulePath, "utf-8")
                    );

                    return {
                        key,
                        ...moduleData
                    };
                })
            );

            // 4️⃣ Retourner un form cohérent
            return {
                postType,
                realEstateType,
                modules
            };
        } catch (error) {
            throw error;
        }
    };

    async getFormByKey(key) {
        try {
            const basePath = path.join(__dirname, "../data/forms/modules");
            const filePath = path.join(basePath, `${key}.json`);

            if (!fs.existsSync(filePath)) {
                throw new Error(`Module introuvable: ${key}`);
            }

            const content = fs.readFileSync(filePath, "utf-8");
            const json = JSON.parse(content);

            return json;
        } catch (error) {
            console.error("Erreur getFormByKey:", error.message);
            throw error;
        }
    };
}

module.exports = new FormsService();