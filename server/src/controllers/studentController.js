const asyncHandler = require('../utils/asyncHandler');
const Student = require('../models/Student');
const Institution = require('../models/Institution');
const AuditLog = require('../models/AuditLog');
const AppError = require('../utils/AppError');
const paginate = require('../utils/paginate');
const { presentStudent } = require('../utils/mask');
const { snapshot, decryptSnapshot } = require('../utils/snapshot');
const { parseUpload, templateCsv } = require('../utils/parseUpload');
const { institutionScope, assertInstitutionAccess } = require('../middleware/auth');
const { logAudit } = require('../services/auditService');
const { processRows, levelOf } = require('../services/studentService');
const { normalizeRow, validateRecord } = require('../services/validationEngine');
const { streamCertificate } = require('../services/certificateService');

const getInstitution = async (req) => {
  const id = institutionScope(req);
  if (!id) throw new AppError('institutionId is required', 400);
  const inst = await Institution.findById(id);
  if (!inst) throw new AppError('Institution not found', 404);
  return inst;
};
const loadStudent = async (req) => {
  const s = await Student.findById(req.params.id);
  if (!s) throw new AppError('Student not found', 404);
  assertInstitutionAccess(req, s.institutionId);
  return s;
};

exports.list = asyncHandler(async (req, res) => {
  const { q, course, academicYear, enrolmentStatus } = req.query;
  const f = {};
  const inst = institutionScope(req);
  if (inst) f.institutionId = inst;
  if (q) f.apaarId = new RegExp('^' + String(q).replace(/\D/g, ''));
  if (course) f.course = course;
  if (academicYear) f.academicYear = academicYear;
  if (enrolmentStatus) f.enrolmentStatus = enrolmentStatus;
  res.json(await paginate(Student.find(f).sort({ createdAt: -1 }), req.query, (s) => presentStudent(s, req.user.role)));
});
exports.get = asyncHandler(async (req, res) => res.json(presentStudent(await loadStudent(req), req.user.role)));

exports.create = asyncHandler(async (req, res) => {
  const inst = await getInstitution(req);
  const result = await processRows([req.body], inst, { persist: true, user: req.user, req });
  if (result.summary.errors) return res.status(422).json({ message: 'Record rejected', issues: result.rows[0].issues });
  res.status(201).json({ message: 'Student saved', issues: result.rows[0].issues });
});

exports.bulk = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Attach a .csv or .xlsx file in field "file"', 400);
  const inst = await getInstitution(req);
  const rows = parseUpload(req.file);
  if (!rows.length) throw new AppError('The file has no data rows', 400);
  if (rows.length > 5000) throw new AppError('Maximum 5000 rows per upload', 400);
  const dry = req.query.dryRun === 'true';
  res.status(dry ? 200 : 201).json(await processRows(rows, inst, { persist: !dry, user: req.user, req }));
});
exports.template = (req, res) => {
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="student-upload-template.csv"');
  res.send(templateCsv());
};

const EDITABLE = ['name', 'dob', 'gender', 'course', 'academicYear', 'admissionCategory', 'isNRI', 'isOCI', 'isForeignNational', 'isSupernumerary', 'enrolmentStatus', 'contact'];
exports.update = asyncHandler(async (req, res) => {
  const s = await loadStudent(req);
  const inst = await Institution.findById(s.institutionId);
  const before = snapshot(s);
  const merged = normalizeRow({ ...s.toJSON(), ...req.body, apaarId: s.apaarId });
  const errors = validateRecord(merged, { level: levelOf(inst, merged) }).filter((i) => i.severity === 'ERROR');
  if (errors.length) return res.status(422).json({ message: 'Update rejected', issues: errors });
  EDITABLE.forEach((f) => { if (merged[f] !== undefined) s[f] = typeof merged[f] === 'boolean' ? merged[f] : merged[f] || undefined; });
  await s.save();
  await logAudit({ req, action: 'STUDENT_UPDATED', entity: 'Student', entityId: s.id, before, after: snapshot(s) });
  res.json(presentStudent(s, req.user.role));
});
exports.history = asyncHandler(async (req, res) => {
  const s = await loadStudent(req);
  const logs = await AuditLog.find({ entity: 'Student', entityId: s.id }).sort({ timestamp: -1 }).limit(100);
  const mask = req.user.role === 'AUDITOR';
  res.json(logs.map((l) => ({ id: l.id, action: l.action, user: l.userEmail, timestamp: l.timestamp, before: mask ? undefined : decryptSnapshot(l.before), after: mask ? undefined : decryptSnapshot(l.after) })));
});
exports.certificate = asyncHandler(async (req, res) => {
  const s = await loadStudent(req);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="record-${s.apaarId}.pdf"`);
  await logAudit({ req, action: 'CERTIFICATE_GENERATED', entity: 'Student', entityId: s.id });
  await streamCertificate(s, res);
});
