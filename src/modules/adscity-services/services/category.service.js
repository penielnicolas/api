const servicesCats = require('../config/services.categories.json');
const { validateCategories } = require('../config/validation');

class CategoryService {
    constructor() {
        this.categories = null;
        this.slugMap = null;
        this.init();
    }

    init() {
        try {
            this.categories = validateCategories(servicesCats);
            this.buildSlugMap();
        } catch (error) {
            console.error('Failed to load categories:', error);
            this.categories = [];
        }
    }

    buildSlugMap() {
        this.slugMap = new Map();
        for (const parent of this.categories) {
            this.slugMap.set(parent.slug, { type: 'parent', data: parent });
            for (const child of parent.children) {
                this.slugMap.set(child.slug, { type: 'child', data: child, parent: parent.name });
            }
        }
    }

    async getCategories() {
        return servicesCats;
    }

    async getCategoryBySlug(slug) {
        return this.slugMap.get(slug) || null;
    }

    async getParentCategories() {
        return this.categories.filter(cat => cat.level === 1);
    }

    async getChildrenOfParent(parentSlug) {
        const parent = this.categories.find(cat => cat.slug === parentSlug);
        return parent ? parent.children : [];
    }

    async searchCategories(query) {
        const lowerQuery = query.toLowerCase();
        const results = [];

        for (const parent of this.categories) {
            if (parent.name.toLowerCase().includes(lowerQuery)) {
                results.push({ type: 'parent', ...parent });
            }
            for (const child of parent.children) {
                if (child.name.toLowerCase().includes(lowerQuery)) {
                    results.push({ type: 'child', parent: parent.name, ...child });
                }
            }
        }
        return results;
    }
}

module.exports = new CategoryService();