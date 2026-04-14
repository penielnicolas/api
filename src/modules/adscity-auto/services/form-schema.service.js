const path = require('path');
const fs = require('fs').promises;

class AutoFormSchemaService {
    async getFieldsBySlug(slug) {
        console.log("Paramètre ", slug)
        const formSchemaPath = path.join(__dirname, `../data/forms/${slug}.form.json`);
        const formSchemaData = await fs.readFile(formSchemaPath, 'utf8');
        const parsed = JSON.parse(formSchemaData);

        if (parsed) {
            return parsed;
        } else {
            return null;
        }
    };
};

module.exports = new AutoFormSchemaService();