const asyncHandler = require('../utils/asyncHandler');
const Institution = require('../models/Institution');
const AppError = require('../utils/AppError');
const { assertInstitutionAccess } = require('../middleware/auth');
const { randomToken, sha256 } = require('../utils/crypto');
const { logAudit } = require('../services/auditService');

const load = async (req) => {
  assertInstitutionAccess(req, req.params.id);
  const inst = await Institution.findById(req.params.id);
  if (!inst) throw new AppError('Institution not found', 404);
  return inst;
};
exports.list = asyncHandler(async (req, res) => {
  const f = req.user.role === 'INSTITUTION_ADMIN' ? { _id: req.user.institutionId } : req.query.state ? { state: req.query.state } : {};
  res.json(await Institution.find(f).sort({ name: 1 }));
});
exports.create = asyncHandler(async (req, res) => {
  const inst = await Institution.create(req.body);
  await logAudit({ req, action: 'INSTITUTION_CREATED', entity: 'Institution', entityId: inst.id, after: { aicteId: inst.aicteId } });
  res.status(201).json(inst);
});
exports.get = asyncHandler(async (req, res) => res.json(await load(req)));
exports.setCourses = asyncHandler(async (req, res) => {
  const inst = await load(req);
  const before = inst.courses.toObject();
  inst.courses = req.body.courses;
  await inst.save();
  await logAudit({ req, action: 'INTAKE_UPDATED', entity: 'Institution', entityId: inst.id, before, after: req.body.courses });
  res.json(inst);
});
exports.setWebhook = asyncHandler(async (req, res) => {
  const inst = await load(req);
  inst.webhookUrl = req.body.webhookUrl || undefined;
  await inst.save();
  res.json(inst);
});
exports.createApiKey = asyncHandler(async (req, res) => {
  const inst = await load(req);
  const secret = randomToken(24);
  inst.apiKeyHash = sha256(secret);
  await inst.save();
  await logAudit({ req, action: 'API_KEY_ROTATED', entity: 'Institution', entityId: inst.id });
  res.status(201).json({ apiKey: `${inst.id}.${secret}`, note: 'Store this key now; it cannot be shown again.' });
});
