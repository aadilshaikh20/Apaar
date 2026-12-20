const { decrypt } = require('./crypto');
const FIELDS = ['apaarId', 'name', 'dob', 'gender', 'course', 'academicYear', 'admissionCategory', 'isNRI', 'isOCI', 'isForeignNational', 'isSupernumerary', 'enrolmentStatus', 'contact'];
const PII = ['name', 'dob', 'contact'];
/** Raw (still-encrypted PII) snapshot for audit before/after. */
const snapshot = (doc) => {
  const raw = doc.toObject({ getters: false });
  return Object.fromEntries(FIELDS.map((f) => [f, raw[f]]));
};
const decryptSnapshot = (s) => (s ? Object.fromEntries(Object.entries(s).map(([k, v]) => [k, PII.includes(k) ? decrypt(v) : v])) : s);
module.exports = { snapshot, decryptSnapshot, FIELDS };
