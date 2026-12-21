const asyncHandler = require('../utils/asyncHandler');
const ValidationIssue = require('../models/ValidationIssue');
const Student = require('../models/Student');
const { presentStudent } = require('../utils/mask');
const { utilisation } = require('../services/analyticsService');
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
exports.get = asyncHandler(async (req, res) => {
  const issue = await ValidationIssue.findById(req.params.id).populate('institutionId', 'name aicteId');
  if (!issue) throw new AppError('Issue not found', 404);
  assertInstitutionAccess(req, issue.institutionId._id);
  const student = issue.studentId ? await Student.findById(issue.studentId) : null;
  let context = null;
  if (issue.type === 'OVER_INTAKE' && student) {
    const rows = await utilisation({ institutionId: String(issue.institutionId._id), academicYear: student.academicYear });
    context = rows.find((r) => r.course === student.course) || null;
  }
  res.json({ issue, student: student && presentStudent(student, req.user.role), context });
});
exports.update = asyncHandler(async (req, res) => {
  const issue = await ValidationIssue.findById(req.params.id);
  if (!issue) throw new AppError('Issue not found', 404);
  assertInstitutionAccess(req, issue.institutionId);
  const before = issue.status;
  issue.status = req.body.status;
  issue.resolutionNote = req.body.note;
  issue.resolvedBy = req.user.email;
  issue.resolvedAt = new Date();
  await issue.save();
  await logAudit({ req, action: 'ISSUE_STATUS_CHANGED', entity: 'ValidationIssue', entityId: issue.id, before: { status: before }, after: { status: issue.status } });
  emitUpdate(issue.institutionId);
  res.json(issue);
});
