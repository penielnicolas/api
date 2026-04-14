const DOMPurify = require('dompurify');
const { JSDOM } = require('jsdom');

const window = new JSDOM('').window;
const purify = DOMPurify(window);

const SANITIZE_CONFIG = {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'style'],
    KEEP_CONTENT: true
};

const sanitizeString = (value) => {
    if (typeof value !== 'string') return value;
    return purify.sanitize(value, SANITIZE_CONFIG).trim();
};

const sanitizeObject = (obj, fieldsToSkip = []) => {
    if (!obj || typeof obj !== 'object') return obj;

    const sanitized = {};
    for (const [key, value] of Object.entries(obj)) {
        if (fieldsToSkip.includes(key)) {
            sanitized[key] = value;
            continue;
        }

        if (typeof value === 'string') {
            sanitized[key] = sanitizeString(value);
        } else if (Array.isArray(value)) {
            sanitized[key] = value.map(item =>
                typeof item === 'string' ? sanitizeString(item) : item
            );
        } else if (value && typeof value === 'object') {
            sanitized[key] = sanitizeObject(value, fieldsToSkip);
        } else {
            sanitized[key] = value;
        }
    }
    return sanitized;
};

module.exports = { sanitizeString, sanitizeObject };