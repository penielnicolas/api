const { catchAsync } = require("../../../utils/catch-async");
const paymentService = require("../services/payment.service");
const { verifyCinetPaySignature } = require("../utils/signature.helpers");

class CinetPayController {
    handleWebhook = catchAsync(async (req, res, next) => {
        try {
            // raw body is a Buffer (ensure route uses express.raw)
            const rawBody = req.body; // Buffer
            const receivedSignature = req.headers['x-cinetpay-signature'] || req.headers['signature'] || req.body.signature;

            const secret = process.env.CINETPAY_SECRET;
            const valid = verifyCinetPaySignature(rawBody, secret, receivedSignature);

            if (!valid) {
                console.warn("Invalid CinetPay signature");
                return res.status(403).send("Invalid signature");
            }

            // parse JSON from raw
            const payload = JSON.parse(rawBody.toString("utf8"));

            // process
            await paymentService.processCinetPayWebhook(payload, rawBody);

            res.status(200).send("OK");
        } catch (error) {
            console.error("CinetPay webhook error:", error);
            res.status(500).send("Error");
        }
    });
};

module.exports = new CinetPayController();