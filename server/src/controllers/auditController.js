const asyncHandler = require('../utils/asyncHandler');
const AuditLog = require('../models/AuditLog');
const paginate = require('../utils/paginate');

exports.list = asyncHandler(async (req, res) => {
  const f = {};
  ['action', 'entity'].forEach((k) => req.query[k] && (f[k] = req.query[k]));
  if (req.query.user) f.userEmail = req.query.user;
  // before/after snapshots hold encrypted PII, so the list view never returns them
  res.json(await paginate(AuditLog.find(f).select('-before -after').sort({ timestamp: -1 }), req.query));
});
