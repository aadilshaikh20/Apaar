const asyncHandler = require('../utils/asyncHandler');
const svc = require('../services/analyticsService');

exports.aicte = asyncHandler(async (req, res) => res.json(await svc.aicteDashboard({ state: req.query.state, academicYear: req.query.academicYear })));
exports.institution = asyncHandler(async (req, res) => {
  const id = req.user.role === 'INSTITUTION_ADMIN' ? String(req.user.institutionId) : req.query.institutionId;
  if (!id) return res.status(400).json({ message: 'institutionId is required' });
  res.json(await svc.institutionDashboard(id, req.query.academicYear));
});
exports.risk = asyncHandler(async (req, res) => res.json(await svc.riskScores({ state: req.query.state })));
