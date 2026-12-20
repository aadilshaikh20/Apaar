const asyncHandler = require('../utils/asyncHandler');
const svc = require('../services/verificationService');
const VerificationRequest = require('../models/VerificationRequest');
const paginate = require('../utils/paginate');

exports.verify = asyncHandler(async (req, res) => res.json(await svc.verify(req.body, req)));
exports.list = asyncHandler(async (req, res) => {
  const f = req.user.role === 'VERIFIER' ? { verifier: req.user._id } : {};
  res.json(await paginate(VerificationRequest.find(f).sort({ createdAt: -1 }).populate('verifier', 'name email organisation'), req.query));
});
exports.publicVerify = asyncHandler(async (req, res) => res.json(await svc.publicVerify(req.params.token)));
exports.grant = asyncHandler(async (req, res) => res.status(201).json(await svc.grantConsent(req.body)));
exports.revoke = asyncHandler(async (req, res) => res.json(await svc.revokeConsent(req.body)));
exports.consents = asyncHandler(async (req, res) => res.json(await svc.listConsents(req.body)));
