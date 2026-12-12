// Thin wrapper around Paystack's REST API — initializing a transaction
// (gets a checkout URL to redirect the user to) and verifying a webhook
// signature (so only genuine Paystack events can mark a request paid).
import crypto from 'node:crypto';

const PAYSTACK_BASE = 'https://api.paystack.co';

export async function initializeTransaction({ email, amountKobo, reference, callbackUrl, metadata }) {
  const res = await fetch(`${PAYSTACK_BASE}/transaction/initialize`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, amount: amountKobo, reference, callback_url: callbackUrl, metadata }),
  });
  const data = await res.json();
  if (!data.status) throw new Error(data.message || 'Paystack initialization failed');
  return data.data; // { authorization_url, access_code, reference }
}

// Paystack signs each webhook body with HMAC-SHA512 using the secret
// key — verifying this is the only way to trust that a "payment
// succeeded" event actually came from Paystack and not a forged request.
export function verifyWebhookSignature(rawBody, signatureHeader) {
  const hash = crypto.createHmac('sha512', process.env.PAYSTACK_SECRET_KEY).update(rawBody).digest('hex');
  return hash === signatureHeader;
}
