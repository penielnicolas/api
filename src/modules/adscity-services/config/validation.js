const Joi = require('joi');

const categorySchema = Joi.object({
    name: Joi.string().required(),
    slug: Joi.string().required(),
    image: Joi.string().allow(''),
    level: Joi.number().valid(1).required(),
    module: Joi.string().valid('services', 'auto', 'listing').required(),
    children: Joi.array().items(
        Joi.object({
            name: Joi.string().required(),
            slug: Joi.string().required(),
            image: Joi.string().allow(''),
            module: Joi.string().valid('services', 'auto', 'listing'),
            level: Joi.number().valid(2).required()
        })
    )
});

function validateCategories(categories) {
    for (const cat of categories) {
        const { error } = categorySchema.validate(cat);
        if (error) throw new Error(`Invalid category ${cat.name}: ${error.message}`);
    }
    return categories;
}

module.exports = { validateCategories };