const { catchAsync } = require("../../../utils/catch-async");
const { verifyMoovSignature, verifyOrangeToken, verifyMtnSignature } = require("../utils/signature.helpers");

class MobileMoneyController {
    mtnWebhook = catchAsync(async (req, res, next) => {
        try {
            const raw = req.body; // Buffer
            const receivedSig = req.headers['x-mtn-signature'] || req.headers['x-signature'];
            const secret = process.env.MTN_SECRET;

            if (!verifyMtnSignature(raw, secret, receivedSig)) {
                console.warn("Invalid MTN signature");
                return res.status(403).send("Invalid signature");
            }

            const payload = JSON.parse(raw.toString("utf8"));
            await paymentService.processMobileMoneyWebhook("MTN", payload);
            res.status(200).send("OK");
        } catch (error) {
            console.error("MTN webhook error:", error);
            res.status(500).send("Error");
        }
    });

    orangeWebhook = catchAsync(async (req, res, next) => {
        try {
            const token = req.headers['x-orange-token'] || req.headers['authorization'];
            if (!verifyOrangeToken(token, process.env.ORANGE_WEBHOOK_TOKEN)) {
                console.warn("Invalid Orange token");
                return res.status(403).send("Invalid token");
            }

            const payload = req.body; // maybe parsed JSON (if not raw)
            await paymentService.processMobileMoneyWebhook("ORANGE", payload);
            res.status(200).send("OK");
        } catch (error) {
            console.error("Orange webhook error:", error);
            res.status(500).send("Error");
        }
    });

    moovWebhook = catchAsync(async (req, res, next) => {
        try {
            const payload = req.body; // parsed or raw - adjust below
            const receivedSignature = payload.signature || req.headers['x-moov-signature'];
            if (!verifyMoovSignature(payload, process.env.MOOV_SECRET, receivedSignature)) {
                console.warn("Invalid Moov signature");
                return res.status(403).send("Invalid signature");
            }

            await paymentService.processMobileMoneyWebhook("MOOV", payload);
            res.status(200).send("OK");
        } catch (error) {
            console.error("Orange webhook error:", error);
            res.status(500).send("Error");
        }
    });
};

module.exports = new MobileMoneyController();