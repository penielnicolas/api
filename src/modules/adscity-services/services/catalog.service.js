const servicesCats = require('../config/services.categories.json');
class CatalogService {
    async getCatalog() {
        return servicesCats
    }
};

module.exports = new CatalogService();