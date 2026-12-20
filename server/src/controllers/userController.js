const asyncHandler = require('../utils/asyncHandler');
const User = require('../models/User');
const paginate = require('../utils/paginate');
const { logAudit } = require('../services/auditService');

exports.create = asyncHandler(async (req, res) => {
  const { password, ...rest } = req.body;
  const user = new User(rest);
  await user.setPassword(password);
  await user.save();
  await logAudit({ req, action: 'USER_CREATED', entity: 'User', entityId: user.id, after: { email: user.email, role: user.role } });
  res.status(201).json(user);
});
exports.list = asyncHandler(async (req, res) => res.json(await paginate(User.find().sort({ createdAt: -1 }), req.query)));
