// utils/deviceUtils.js
function createDeviceSignature(session) {
    const components = [
        session.deviceType,
        session.browser,
        session.os,
        extractMajorVersion(session.userAgent)
    ].filter(Boolean).join('|');

    return components.toLowerCase();
}

function extractMajorVersion(userAgent) {
    if (!userAgent) return null;

    const chromeMatch = userAgent.match(/Chrome\/(\d+)/);
    if (chromeMatch) return `chrome_${chromeMatch[1]}`;

    const firefoxMatch = userAgent.match(/Firefox\/(\d+)/);
    if (firefoxMatch) return `firefox_${firefoxMatch[1]}`;

    const safariMatch = userAgent.match(/Safari\/(\d+)/);
    if (safariMatch) return `safari_${safariMatch[1]}`;

    return null;
}

function analyzeUserAgent(userAgent) {
    const ua = userAgent || '';

    return {
        deviceType: ua.includes('Mobile') ? 'Mobile' :
            ua.includes('Tablet') ? 'Tablet' : 'Desktop',
        browser: ua.includes('Chrome') ? 'Chrome' :
            ua.includes('Firefox') ? 'Firefox' :
                ua.includes('Safari') ? 'Safari' : 'Unknown',
        os: ua.includes('Windows') ? 'Windows' :
            ua.includes('Mac') ? 'macOS' :
                ua.includes('Linux') ? 'Linux' :
                    ua.includes('Android') ? 'Android' :
                        ua.includes('iOS') ? 'iOS' : 'Unknown'
    };
}

module.exports = {
    createDeviceSignature,
    extractMajorVersion,
    analyzeUserAgent
};