const asyncHandler = require('../utils/asyncHandler');
const auth = require('../services/authService');
const cfg = require('../config/env');
const { logAudit } = require('../services/auditService');

exports.login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await auth.login(req.body.email, req.body.password);
  await logAudit({ req, user, action: 'LOGIN', entity: 'User', entityId: user.id });
  res.json({ user, accessToken, refreshToken });
});
exports.refresh = asyncHandler(async (req, res) => res.json(await auth.refresh(req.body.refreshToken)));
exports.logout = asyncHandler(async (req, res) => { await auth.logout(req.body.refreshToken || ''); res.status(204).end(); });
exports.forgot = asyncHandler(async (req, res) => {
  const token = await auth.forgotPassword(req.body.email);
  // Same response whether or not the account exists. The token is only echoed outside production (no mailer in this prototype).
  res.json({ message: 'If the account exists, a reset link has been sent.', ...(!cfg.isProd && token && { devResetToken: token }) });
});
exports.reset = asyncHandler(async (req, res) => { await auth.resetPassword(req.body.token, req.body.password); res.json({ message: 'Password updated. Please sign in.' }); });
exports.me = (req, res) => res.json({ user: req.user });
