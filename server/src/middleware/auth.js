const jwt = require('jsonwebtoken');
const cfg = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');

const authenticate = async (req, res, next) => {
  try {
    const h = req.headers.authorization || '';
    if (!h.startsWith('Bearer ')) throw new AppError('Authentication required', 401);
    const p = jwt.verify(h.slice(7), cfg.jwtAccessSecret);
    const user = await User.findById(p.sub);
    if (!user || !user.isActive) throw new AppError('Invalid user', 401);
    req.user = user;
    next();
  } catch (e) {
    next(['JsonWebTokenError', 'TokenExpiredError'].includes(e.name) ? new AppError('Invalid or expired token', 401) : e);
  }
};
const authorize = (...roles) => (req, res, next) => (roles.includes(req.user.role) ? next() : next(new AppError('Forbidden', 403)));

/** Institution admins are pinned to their own institution; others may choose one. */
const institutionScope = (req) =>
  req.user.role === 'INSTITUTION_ADMIN' ? String(req.user.institutionId) : req.query.institutionId || req.body?.institutionId || null;
const assertInstitutionAccess = (req, instId) => {
  if (req.user.role === 'INSTITUTION_ADMIN' && String(req.user.institutionId) !== String(instId)) throw new AppError('Forbidden', 403);
};
module.exports = { authenticate, authorize, institutionScope, assertInstitutionAccess };
