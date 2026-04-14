const path = require('path');
const { AppError } = require('../../../utils/app-error');
const { prisma } = require('../../../config/database');
const fs = require('fs').promises;

class FormSchemaService {

    /**
     * Récupère le schéma de formulaire pour une sous-catégorie donnée
     * @param {string} slug - slug de la sous-catégorie (ex: "phones", "laptops")
     */
    async getFieldsBySlug(slug) {
        console.log(`Fetching form schema for slug: ${slug}`);

        const subCategory = await prisma.adCategory.findUnique({
            where: { slug },
            include: { parent: true }
        });

        if (!subCategory) {
            throw new AppError(`Aucune catégorie trouvée pour le slug "${slug}"`, 404);
        }

        if (subCategory.level !== 2) {
            throw new AppError(`Le slug "${slug}" ne correspond pas à une sous-catégorie (level 2)`, 400);
        }

        const moduleSlug = subCategory.parent?.slug;

        if (!moduleSlug) {
            throw new AppError(`Impossible de déterminer le module parent pour "${slug}"`, 404);
        }

        const categoryFormsPath = path.join(
            __dirname,
            `../config/modules/${moduleSlug}/category_forms.json`
        );

        let categoryFormsData;
        try {
            const fileContent = await fs.readFile(categoryFormsPath, 'utf8');
            categoryFormsData = JSON.parse(fileContent);
        } catch (error) {
            // ⚠️ Retourner un schéma par défaut au lieu de planter
            console.warn(`⚠️ Module "${moduleSlug}" non trouvé, utilisation du schéma par défaut`);
            return this.getDefaultSchema(subCategory);
        }

        // 4. Trouver la configuration du formulaire pour cette sous-catégorie
        const categoryForm = categoryFormsData?.category_forms?.find(
            cf => cf.slug === slug
        );

        if (!categoryForm) {
            throw new AppError(`Aucune configuration trouvée pour la sous-catégorie "${slug}"`, 404);
        }

        console.log(`Loaded category form for ${subCategory.name}:`, categoryForm);

        // 5. Charger fields.json du module parent (tous les champs disponibles)
        const fieldsPath = path.join(
            __dirname,
            `../config/modules/${moduleSlug}/fields.json`
        );

        let fieldsData;
        try {
            const fileContent = await fs.readFile(fieldsPath, 'utf8');
            fieldsData = JSON.parse(fileContent);
        } catch (error) {
            throw new AppError(`Impossible de charger fields.json pour le module "${moduleSlug}"`, 500);
        }

        const allFields = Object.entries(fieldsData.fields || {}).map(([name, props]) => ({ name, ...props }));

        // 6. Charger field_groups.json du module parent
        const fieldGroupsPath = path.join(
            __dirname,
            `../config/modules/${moduleSlug}/field_groups.json`
        );

        let fieldGroupsData;
        try {
            const fileContent = await fs.readFile(fieldGroupsPath, 'utf8');
            fieldGroupsData = JSON.parse(fileContent);
        } catch (error) {
            throw new AppError(`Impossible de charger field_groups.json pour le module "${moduleSlug}"`, 500);
        }

        const allFieldGroups = fieldGroupsData.field_groups || [];

        // 7. Filtrer les champs selon les groupes requis par cette catégorie
        const requiredGroupIds = categoryForm.form_groups || [];

        // Récupérer tous les noms de champs des groupes requis
        const requiredFieldNames = new Set();
        for (const groupId of requiredGroupIds) {
            const group = allFieldGroups.find(g => g.id === groupId);
            if (group && group.fields) {
                group.fields.forEach(fieldName => requiredFieldNames.add(fieldName));
            }
        }

        // Filtrer les champs
        const filteredFields = allFields.filter(field =>
            requiredFieldNames.has(field.name)
        );

        // 8. Retourner les champs avec leurs métadonnées
        return {
            category: {
                slug: subCategory.slug,
                name: subCategory.name,
                parent: subCategory.parent?.name,
                module: moduleSlug
            },
            fields: filteredFields,
            fieldGroups: allFieldGroups.filter(g => requiredGroupIds.includes(g.id)),
            categoryForm: {
                label: categoryForm.label,
                note: categoryForm.note || null
            }
        };
    }

    /**
     * Récupère uniquement la liste des champs pour une sous-catégorie
     * (version simplifiée)
     */
    async getFieldsOnly(slug) {
        const schema = await this.getFieldsBySlug(slug);
        return schema.fields;
    }

    /**
     * Récupère les field groups pour une sous-catégorie
     */
    async getFieldGroupsBySlug(slug) {
        const schema = await this.getFieldsBySlug(slug);
        return schema.fieldGroups;
    }

    /**
     * Valide que les données d'un formulaire correspondent au schéma
     * @param {string} slug - slug de la sous-catégorie
     * @param {object} data - données à valider
     */
    async validateFormData(slug, data) {
        const fields = await this.getFieldsOnly(slug);

        const errors = [];
        const validated = {};

        for (const field of fields) {
            const value = data[field.name];

            // Vérifier les champs requis
            if (field.required && (value === undefined || value === null || value === '')) {
                errors.push(`Le champ "${field.label}" est requis`);
                continue;
            }

            if (value !== undefined && value !== null && value !== '') {
                // Validation du type
                switch (field.type) {
                    case 'number':
                        if (isNaN(Number(value))) {
                            errors.push(`Le champ "${field.label}" doit être un nombre`);
                        } else {
                            validated[field.name] = Number(value);
                        }
                        break;

                    case 'boolean':
                        validated[field.name] = Boolean(value);
                        break;

                    case 'select':
                        if (field.options && !field.options.includes(value)) {
                            errors.push(`La valeur "${value}" n'est pas valide pour le champ "${field.label}"`);
                        } else {
                            validated[field.name] = value;
                        }
                        break;

                    default:
                        validated[field.name] = value;
                }

                // Validation additionnelle (min, max, etc.)
                if (field.validation) {
                    if (field.validation.min !== undefined && value < field.validation.min) {
                        errors.push(`Le champ "${field.label}" doit être ≥ ${field.validation.min}`);
                    }
                    if (field.validation.max !== undefined && value > field.validation.max) {
                        errors.push(`Le champ "${field.label}" doit être ≤ ${field.validation.max}`);
                    }
                    if (field.validation.minLength !== undefined && value.length < field.validation.minLength) {
                        errors.push(`Le champ "${field.label}" doit contenir au moins ${field.validation.minLength} caractères`);
                    }
                    if (field.validation.maxLength !== undefined && value.length > field.validation.maxLength) {
                        errors.push(`Le champ "${field.label}" doit contenir au maximum ${field.validation.maxLength} caractères`);
                    }
                }
            }
        }

        if (errors.length > 0) {
            throw new AppError(`Validation échouée: ${errors.join(', ')}`, 400);
        }

        return validated;
    }

    /**
 * Schéma par défaut quand aucun module n'est trouvé
 */
    getDefaultSchema(category) {
        return {
            category: {
                slug: category.slug,
                name: category.name,
                parent: category.parent?.name,
                module: null,
                isDefault: true
            },
            fields: [
                { name: "titre_annonce", type: "text", label: "Titre de l'annonce", required: true },
                { name: "description", type: "textarea", label: "Description", required: true },
                { name: "photos", type: "images", label: "Photos", required: false, validation: { max: 8 } },
                { name: "prix", type: "number", label: "Prix (FCFA)", required: false },
                { name: "ville", type: "select", label: "Ville", required: true, options: ["Abidjan", "Bouaké", "Daloa", "San-Pédro", "Korhogo", "Yamoussoukro", "Man", "Autre"] },
                { name: "contact_nom", type: "text", label: "Nom", required: true },
                { name: "contact_tel", type: "phone", label: "Téléphone", required: true },
                { name: "whatsapp", type: "phone", label: "WhatsApp", required: false }
            ],
            fieldGroups: [
                { id: "default_base", label: "Informations", fields: ["titre_annonce", "description", "photos", "prix"] },
                { id: "default_localisation", label: "Lieu", fields: ["ville"] },
                { id: "default_contact", label: "Contact", fields: ["contact_nom", "contact_tel", "whatsapp"] }
            ],
            categoryForm: {
                label: category.name,
                note: "Formulaire générique (module non configuré)"
            }
        };
    }
}

module.exports = new FormSchemaService();