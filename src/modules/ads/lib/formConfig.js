const adsCategories = require('../config/ads-categories.json');

const index = {}
function walk(cats) {
    for (const cat of cats) {
        if (cat.formConfig) index[cat.slug] = cat.formConfig
        if (cat.children) walk(cat.children)
    }
};
walk(adsCategories);

module.exports = {
    getFormConfig: (slug) => index[slug] ?? null
};