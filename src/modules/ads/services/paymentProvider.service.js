const axios = require('axios');

const CINETPAY_SECRET = process.env.CINETPAY_SECRET;
const CINETPAY_API_KEY = process.env.CINETPAY_API_KEY;
const CINETPAY_SITE_ID = process.env.CINETPAY_SITE_ID;
const CINETPAY_ENDPOINT = process.env.CINETPAY_ENDPOINT || 'https://api-checkout.cinetpay.com/v2/payment';

class CinetpayService {
    constructor() {
        if (!CINETPAY_SECRET || !CINETPAY_API_KEY || !CINETPAY_SITE_ID) {
            throw new Error('CINETPAY_CONFIG_MISSING', 'Configuration CinetPay manquante');
        }
        this.secret = CINETPAY_SECRET;
        this.apiKey = CINETPAY_API_KEY;
        this.siteId = CINETPAY_SITE_ID;
        this.endpoint = CINETPAY_ENDPOINT;
    }

    async createPayment({ amount, currency, phoneNumber, customerName, customerEmail, transactionId, description }) {
        const payload = {
            amount,
            currency: currency || 'XOF',
            customer_phone_number: phoneNumber,  // format +225XXXXXXXXX
            customer_name: customerName,
            customer_email: customerEmail,
            description: description.slice(0, 50),
            transaction_id: transactionId,        // votre ID interne
            return_url: 'https://adscity.ci/payment/callback',  // URL de retour (optionnelle)
            notify_url: `${process.env.API_BASE_URL}/escrow/webhook/cinetpay`, // webhook
            language: 'fr',
            channels: 'ALL', // ou spécifier ['ORANGEMONEY', 'MTNMONEY', 'WAVE']
        }

        const response = await axios.post(CINETPAY_ENDPOINT, payload, {
            headers: {
                'Content-Type': 'application/json',
                'X-API-Key': CINETPAY_API_KEY,
                'X-Site-Id': CINETPAY_SITE_ID,
            },
        });

        // La réponse CinetPay contient un payment_url ou un token
        return {
            success: true,
            token: response.data.data.token,
            paymentUrl: response.data.data.payment_url,
        };
    }
}

module.exports = new CinetpayService();