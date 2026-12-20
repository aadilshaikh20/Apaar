const jwt = require('jsonwebtoken');
const Student = require('../models/Student');
const Institution = require('../models/Institution');
const Consent = require('../models/Consent');
const User = require('../models/User');
const VerificationRequest = require('../models/VerificationRequest');
const cfg = require('../config/env');
const AppError = require('../utils/AppError');
const { hmac, recordHash, safeEqual } = require('../utils/crypto');
const { maskName, maskApaar } = require('../utils/mask');
const { logAudit } = require('./auditService');

const signToken = (s) => jwt.sign({ sid: s.id, h: s.recordHash }, cfg.verifySecret, { expiresIn: '365d' });
/** Integrity: stored hash matches current fields AND the HMAC signature matches the hash. */
const recordIntact = (s) => s.recordHash === recordHash(s) && safeEqual(s.signature || '', hmac(s.recordHash));

const latestStudent = (apaarId) => Student.findOne({ apaarId }).sort({ createdAt: -1 });

/** Verifier flow: role + consent check, limited fields, always logged. */
async function verify({ apaarId, purpose }, req) {
  const user = req.user;
  const log = (outcome, fieldsReturned = []) =>
    VerificationRequest.create({ verifier: user._id, apaarId, purpose, outcome, fieldsReturned, ip: req.ip });
  const student = await latestStudent(apaarId);
  if (!student) { await log('NOT_FOUND'); throw new AppError('No record found for this APAAR ID', 404); }
  const consent = await Consent.findOne({ apaarId, grantedTo: user._id, revoked: false, expiresAt: { $gt: new Date() }, scope: 'VERIFY' });
  if (!consent) { await log('DENIED_NO_CONSENT'); throw new AppError('The student has not granted you consent to verify this record', 403); }
  if (!recordIntact(student)) { await log('RECORD_INVALID'); throw new AppError('Record failed integrity check', 409); }
  const inst = await Institution.findById(student.institutionId).select('name state');
  const result = {
    apaarId: student.apaarId, name: student.name, institution: inst?.name, course: student.course,
    academicYear: student.academicYear, enrolmentStatus: student.enrolmentStatus, recordValid: true, verificationToken: signToken(student),
  };
  await log('VERIFIED', Object.keys(result));
  await logAudit({ req, action: 'VERIFY_RECORD', entity: 'Student', entityId: student.id, after: { purpose } });
  return result;
}

/** Public QR page: validates the signed token and the live record. Exposes only masked data. */
async function publicVerify(token) {
  let p;
  try { p = jwt.verify(token, cfg.verifySecret); } catch { return { valid: false, reason: 'Token is invalid or expired' }; }
  const s = await Student.findById(p.sid);
  if (!s) return { valid: false, reason: 'Record not found' };
  if (s.recordHash !== p.h || !recordIntact(s)) return { valid: false, reason: 'Record has changed or failed integrity check since issue' };
  const inst = await Institution.findById(s.institutionId).select('name');
  return { valid: true, apaarId: maskApaar(s.apaarId), name: maskName(s.name), institution: inst?.name, course: s.course, academicYear: s.academicYear, enrolmentStatus: s.enrolmentStatus };
}

// ---- Student-controlled consent (student proves identity with APAAR ID + DOB; swap for OTP/DigiLocker in production)
async function identifyStudent(apaarId, dob) {
  const docs = await Student.find({ apaarId }).select('dobIdx');
  if (!docs.length || !docs.some((d) => d.dobIdx === hmac(dob))) throw new AppError('APAAR ID and date of birth do not match', 401);
  return docs;
}
async function grantConsent({ apaarId, dob, verifierEmail, days }) {
  const docs = await identifyStudent(apaarId, dob);
  const verifier = await User.findOne({ email: verifierEmail.toLowerCase(), role: 'VERIFIER', isActive: true });
  if (!verifier) throw new AppError('No verifier account with that email', 404);
  const consent = await Consent.create({ apaarId, grantedTo: verifier._id, scope: ['VERIFY'], expiresAt: new Date(Date.now() + days * 864e5) });
  await Student.updateMany({ _id: { $in: docs.map((d) => d._id) } }, { consentStatus: 'GRANTED' });
  await logAudit({ action: 'CONSENT_GRANTED', entity: 'Consent', entityId: consent.id, after: { apaarId, verifierEmail, days } });
  return consent;
}
async function revokeConsent({ apaarId, dob, consentId }) {
  const docs = await identifyStudent(apaarId, dob);
  const f = { apaarId, revoked: false, ...(consentId && { _id: consentId }) };
  const r = await Consent.updateMany(f, { revoked: true, revokedAt: new Date() });
  if (!(await Consent.exists({ apaarId, revoked: false, expiresAt: { $gt: new Date() } })))
    await Student.updateMany({ _id: { $in: docs.map((d) => d._id) } }, { consentStatus: 'REVOKED' });
  await logAudit({ action: 'CONSENT_REVOKED', entity: 'Consent', entityId: consentId || apaarId, after: { apaarId, count: r.modifiedCount } });
  return { revoked: r.modifiedCount };
}
async function listConsents({ apaarId, dob }) {
  await identifyStudent(apaarId, dob);
  return Consent.find({ apaarId }).populate('grantedTo', 'name email organisation').sort({ createdAt: -1 });
}
module.exports = { verify, publicVerify, grantConsent, revokeConsent, listConsents, signToken, recordIntact };
