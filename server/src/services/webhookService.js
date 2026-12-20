const { hmac } = require('../utils/crypto');
const logger = require('../config/logger');

/** POSTs a signed payload (x-signature = HMAC-SHA256 of body) to the institution's webhook. */
async function notifyWebhook(institution, payload) {
  if (!institution?.webhookUrl) return;
  const body = JSON.stringify({ event: 'validation.completed', institutionId: String(institution._id), ...payload });
  try {
    await fetch(institution.webhookUrl, { method: 'POST', headers: { 'content-type': 'application/json', 'x-signature': hmac(body) }, body, signal: AbortSignal.timeout(5000) });
  } catch (e) {
    logger.warn(`webhook to ${institution.webhookUrl} failed: ${e.message}`);
  }
}
module.exports = { notifyWebhook };
