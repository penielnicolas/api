const VEHICLE_CATEGORIES = require("../data");

class AutoCategoryService {
    async getCategories() {
        return VEHICLE_CATEGORIES;
    }
};

module.exports = new AutoCategoryService();