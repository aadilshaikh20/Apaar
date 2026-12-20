const AuditLog = require('../models/AuditLog');
const logger = require('../config/logger');

async function logAudit({ req, user, action, entity, entityId, before, after }) {
  try {
    const u = user || req?.user;
    await AuditLog.create({ user: u?._id, userEmail: u?.email, action, entity, entityId: entityId && String(entityId), before, after, ip: req?.ip });
  } catch (e) {
    logger.error(`audit failed: ${e.message}`);
  }
}
module.exports = { logAudit };
