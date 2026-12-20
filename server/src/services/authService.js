const jwt = require('jsonwebtoken');
const User = require('../models/User');
const cfg = require('../config/env');
const AppError = require('../utils/AppError');
const logger = require('../config/logger');
const { sha256, randomToken } = require('../utils/crypto');

const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;

const issueTokens = (user) => ({
  accessToken: jwt.sign({ sub: user.id, role: user.role }, cfg.jwtAccessSecret, { expiresIn: cfg.accessTtl }),
  refreshToken: jwt.sign({ sub: user.id, jti: randomToken(8) }, cfg.jwtRefreshSecret, { expiresIn: cfg.refreshTtl }),
});
async function storeRefresh(user, token) {
  const live = (user.refreshTokens || []).filter((t) => t.expiresAt > new Date()).slice(-4);
  live.push({ hash: sha256(token), expiresAt: new Date(Date.now() + 7 * 864e5) });
  user.refreshTokens = live;
  await user.save();
}

async function login(email, password) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash +refreshTokens');
  if (!user || !user.isActive) throw new AppError('Invalid credentials', 401);
  if (user.lockUntil && user.lockUntil > new Date()) throw new AppError('Account temporarily locked after repeated failed logins. Try again later.', 423);
  if (!(await user.checkPassword(password))) {
    user.failedLogins += 1;
    if (user.failedLogins >= MAX_FAILS) { user.lockUntil = new Date(Date.now() + LOCK_MS); user.failedLogins = 0; }
    await user.save();
    throw new AppError('Invalid credentials', 401);
  }
  user.failedLogins = 0;
  user.lockUntil = undefined;
  const tokens = issueTokens(user);
  await storeRefresh(user, tokens.refreshToken);
  return { user, ...tokens };
}

async function refresh(token) {
  let p;
  try { p = jwt.verify(token, cfg.jwtRefreshSecret); } catch { throw new AppError('Invalid refresh token', 401); }
  const user = await User.findById(p.sub).select('+refreshTokens');
  const h = sha256(token);
  if (!user || !user.isActive || !user.refreshTokens.some((t) => t.hash === h)) throw new AppError('Invalid refresh token', 401);
  user.refreshTokens = user.refreshTokens.filter((t) => t.hash !== h); // rotation
  const tokens = issueTokens(user);
  await storeRefresh(user, tokens.refreshToken);
  return tokens;
}

async function logout(token) {
  try {
    const p = jwt.verify(token, cfg.jwtRefreshSecret);
    await User.updateOne({ _id: p.sub }, { $pull: { refreshTokens: { hash: sha256(token) } } });
  } catch { /* already invalid */ }
}

/** Returns the raw token (caller must only expose it outside production; production should email it). */
async function forgotPassword(email) {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) return null;
  const raw = randomToken();
  user.resetTokenHash = sha256(raw);
  user.resetExpires = new Date(Date.now() + 30 * 60000);
  await user.save();
  if (!cfg.isProd) logger.info(`Password reset token for ${email}: ${raw}`);
  return raw;
}
async function resetPassword(token, password) {
  const user = await User.findOne({ resetTokenHash: sha256(token), resetExpires: { $gt: new Date() } }).select('+resetTokenHash');
  if (!user) throw new AppError('Invalid or expired reset token', 400);
  await user.setPassword(password);
  user.resetTokenHash = undefined;
  user.resetExpires = undefined;
  user.refreshTokens = [];
  user.failedLogins = 0;
  user.lockUntil = undefined;
  await user.save();
}
module.exports = { login, refresh, logout, forgotPassword, resetPassword, MAX_FAILS };
