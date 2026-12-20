const asyncHandler = require('../utils/asyncHandler');
const ValidationIssue = require('../models/ValidationIssue');
const AppError = require('../utils/AppError');
const paginate = require('../utils/paginate');
const { institutionScope, assertInstitutionAccess } = require('../middleware/auth');
const { logAudit } = require('../services/auditService');
const { emitUpdate } = require('../services/realtime');

exports.list = asyncHandler(async (req, res) => {
  const f = {};
  const inst = institutionScope(req);
  if (inst) f.institutionId = inst;
  ['status', 'type', 'severity'].forEach((k) => req.query[k] && (f[k] = req.query[k]));
  res.json(await paginate(ValidationIssue.find(f).sort({ createdAt: -1 }).populate('institutionId', 'name aicteId'), req.query));
});
exports.update = asyncHandler(async (req, res) => {
  const issue = await ValidationIssue.findById(req.params.id);
  if (!issue) throw new AppError('Issue not found', 404);
  assertInstitutionAccess(req, issue.institutionId);
  const before = issue.status;
  issue.status = req.body.status;
  await issue.save();
  await logAudit({ req, action: 'ISSUE_STATUS_CHANGED', entity: 'ValidationIssue', entityId: issue.id, before: { status: before }, after: { status: issue.status } });
  emitUpdate(issue.institutionId);
  res.json(issue);
});
