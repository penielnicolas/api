const crypto = require("crypto");

/**
 * Compute HMAC SHA256 hex
 */
function hmacSha256Hex(secret, payload) {
    return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

/**
 * CinetPay: payload is JSON string, token is secret.
 * CinetPay sometimes sends signature field in body; adapt if needed.
 */
function verifyCinetPaySignature(rawBodyBuffer, secret, receivedSignature) {
    if (!receivedSignature) return false;
    const computed = hmacSha256Hex(secret, rawBodyBuffer);
    return safeCompare(receivedSignature, computed);
}

/**
 * MTN signature verification (example HMAC SHA256)
 * Expect header "x-mtn-signature"
 */
function verifyMtnSignature(rawBodyBuffer, secret, receivedSignature) {
    if (!receivedSignature) return false;
    const computed = hmacSha256Hex(secret, rawBodyBuffer);
    return safeCompare(receivedSignature, computed);
}

/**
 * Orange: simple token in header
 */
function verifyOrangeToken(receivedToken, expectedToken) {
    return safeCompare(receivedToken || "", expectedToken || "");
}

/**
 * Moov: example MD5-based signature from concatenation (provider-specific)
 */
function verifyMoovSignature(bodyObj, secret, receivedSignature) {
    // Example: signature = md5(transaction_id + secret)
    const md5 = crypto.createHash("md5").update((bodyObj.transaction_id || "") + secret).digest("hex");
    return safeCompare(receivedSignature, md5);
}

/**
 * Constant-time compare to avoid timing attacks
 */
function safeCompare(a, b) {
    try {
        const bufA = Buffer.from(String(a));
        const bufB = Buffer.from(String(b));
        if (bufA.length !== bufB.length) return false;
        return crypto.timingSafeEqual(bufA, bufB);
    } catch {
        return false;
    }
}

module.exports = {
    verifyCinetPaySignature,
    verifyMtnSignature,
    verifyOrangeToken,
    verifyMoovSignature,
    hmacSha256Hex,
    safeCompare,
};
