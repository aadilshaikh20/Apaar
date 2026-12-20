const Institution = require('../models/Institution');
const AppError = require('../utils/AppError');
const { sha256, safeEqual } = require('../utils/crypto');

/** x-api-key: "<institutionId>.<secret>" */
module.exports = async (req, res, next) => {
  try {
    const [id, secret] = String(req.headers['x-api-key'] || '').split('.');
    if (!id || !secret || !/^[a-f0-9]{24}$/.test(id)) throw new AppError('Valid x-api-key required', 401);
    const inst = await Institution.findById(id).select('+apiKeyHash');
    if (!inst || !inst.apiKeyHash || !safeEqual(sha256(secret), inst.apiKeyHash)) throw new AppError('Invalid API key', 401);
    req.institution = inst;
    next();
  } catch (e) {
    next(e);
  }
};
