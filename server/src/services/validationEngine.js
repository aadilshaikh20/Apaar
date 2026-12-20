/**
 * Pure validation rules (no DB access) so they are easy to unit-test.
 * DB-backed checks (duplicates in DB, cross-institution, intake counts) are
 * orchestrated in studentService.js and reuse the pure helpers below.
 */
const APAAR_RE = /^\d{12}$/;
const LEVEL_AGE = { DIPLOMA: [14, 30], UG: [16, 35], PG: [20, 55], PHD: [21, 65] }; // typical age at admission
const GENDERS = ['MALE', 'FEMALE', 'OTHER'];
const CATEGORIES = ['GENERAL', 'OBC', 'SC', 'ST', 'EWS', 'PWD', 'NRI', 'OCI', 'FN'];
const MANDATORY = ['apaarId', 'name', 'gender', 'course', 'academicYear', 'admissionCategory'];
const STATUSES = ['ACTIVE', 'WITHDRAWN', 'GRADUATED', 'TRANSFERRED'];

const issue = (type, severity, message) => ({ type, severity, message });
const toBool = (v) => ['true', 'yes', 'y', '1'].includes(String(v ?? '').trim().toLowerCase());

/** Accepts yyyy-mm-dd, dd/mm/yyyy, dd-mm-yyyy or Date. Returns ISO yyyy-mm-dd or null. */
function parseDate(v) {
  if (v instanceof Date) return isNaN(v) ? null : v.toISOString().slice(0, 10);
  const s = String(v ?? '').trim();
  let y, m, d;
  let x = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  if (x) [, y, m, d] = x;
  else if ((x = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(s))) [, d, m, y] = x;
  else return null;
  const dt = new Date(Date.UTC(+y, +m - 1, +d));
  if (dt.getUTCFullYear() !== +y || dt.getUTCMonth() !== +m - 1 || dt.getUTCDate() !== +d) return null;
  return dt.toISOString().slice(0, 10);
}

function normalizeRow(raw) {
  const s = (k) => String(raw[k] ?? '').trim();
  return {
    apaarId: s('apaarId').replace(/[\s-]/g, ''),
    name: s('name'),
    dobRaw: s('dob'),
    dob: parseDate(raw.dob) || '',
    gender: s('gender').toUpperCase(),
    course: s('course'),
    academicYear: s('academicYear'),
    admissionCategory: s('admissionCategory').toUpperCase(),
    isNRI: toBool(raw.isNRI),
    isOCI: toBool(raw.isOCI),
    isForeignNational: toBool(raw.isForeignNational),
    isSupernumerary: toBool(raw.isSupernumerary),
    enrolmentStatus: (s('enrolmentStatus') || 'ACTIVE').toUpperCase(),
    contact: s('contact'),
  };
}

const ageOn = (dobIso, ref) => {
  const d = new Date(dobIso + 'T00:00:00Z');
  let a = ref.getUTCFullYear() - d.getUTCFullYear();
  if (ref.getUTCMonth() < d.getUTCMonth() || (ref.getUTCMonth() === d.getUTCMonth() && ref.getUTCDate() < d.getUTCDate())) a--;
  return a;
};

/** Single-record rules. `level` is the course level if known (DIPLOMA|UG|PG|PHD). */
function validateRecord(r, { now = new Date(), level } = {}) {
  const out = [];
  for (const f of MANDATORY) if (!r[f]) out.push(issue('MISSING_FIELD', 'ERROR', `Missing mandatory field: ${f}`));
  if (!r.dob && !r.dobRaw) out.push(issue('MISSING_FIELD', 'ERROR', 'Missing mandatory field: dob'));

  if (r.apaarId && !APAAR_RE.test(r.apaarId)) out.push(issue('INVALID_APAAR', 'ERROR', 'APAAR ID must be exactly 12 digits'));

  if (r.dobRaw && !r.dob) out.push(issue('INVALID_DATE', 'ERROR', `Invalid date of birth "${r.dobRaw}" (use yyyy-mm-dd or dd/mm/yyyy)`));
  if (r.dob) {
    const age = ageOn(r.dob, now);
    if (new Date(r.dob) > now) out.push(issue('INVALID_DATE', 'ERROR', 'Date of birth is in the future'));
    else if (age < 10 || age > 80) out.push(issue('INVALID_DATE', 'ERROR', `Implausible age (${age})`));
    else if (level && LEVEL_AGE[level]) {
      const m = /^(\d{4})-\d{2}$/.exec(r.academicYear);
      const ref = m ? new Date(Date.UTC(+m[1], 6, 1)) : now;
      const a = ageOn(r.dob, ref);
      const [lo, hi] = LEVEL_AGE[level];
      if (a < lo || a > hi) out.push(issue('INCONSISTENT_DATA', 'WARNING', `Age ${a} at admission is outside the usual ${lo}-${hi} range for ${level}`));
    }
  }

  if (r.gender && !GENDERS.includes(r.gender)) out.push(issue('INCONSISTENT_DATA', 'ERROR', `Gender must be one of ${GENDERS.join(', ')}`));
  if (r.academicYear) {
    const m = /^(\d{4})-(\d{2})$/.exec(r.academicYear);
    if (!m || (+m[1] + 1) % 100 !== +m[2]) out.push(issue('INCONSISTENT_DATA', 'ERROR', 'Academic year must look like 2024-25'));
  }
  if (r.admissionCategory && !CATEGORIES.includes(r.admissionCategory)) out.push(issue('INCONSISTENT_DATA', 'WARNING', `Unknown admission category ${r.admissionCategory}`));
  if (!STATUSES.includes(r.enrolmentStatus)) out.push(issue('INCONSISTENT_DATA', 'ERROR', `Enrolment status must be one of ${STATUSES.join(', ')}`));

  // NRI / OCI / Foreign National flag conflicts
  const flags = [r.isNRI && 'NRI', r.isOCI && 'OCI', r.isForeignNational && 'Foreign National'].filter(Boolean);
  if (flags.length > 1) out.push(issue('INCONSISTENT_DATA', 'ERROR', `Conflicting flags: ${flags.join(' + ')} cannot all be true`));
  const catFlag = { NRI: r.isNRI, OCI: r.isOCI, FN: r.isForeignNational };
  if (catFlag[r.admissionCategory] === false) out.push(issue('INCONSISTENT_DATA', 'WARNING', `Admission category ${r.admissionCategory} but the matching flag is false`));
  if (flags.length === 1 && !['NRI', 'OCI', 'FN'].includes(r.admissionCategory)) out.push(issue('INCONSISTENT_DATA', 'WARNING', `${flags[0]} flag set but admission category is ${r.admissionCategory}`));
  if (r.isSupernumerary && flags.length === 0) out.push(issue('INCONSISTENT_DATA', 'WARNING', 'Supernumerary seat without NRI/OCI/Foreign National flag'));
  return out;
}

/** Returns [[rowIndex, issue]] for every repeat of an APAAR ID within the same file. */
function findFileDuplicates(rows) {
  const first = new Map();
  const out = [];
  rows.forEach((r, i) => {
    if (!r.apaarId) return;
    if (first.has(r.apaarId)) out.push([i, issue('DUPLICATE_IN_FILE', 'ERROR', `Duplicate APAAR ID in file (first seen at row ${first.get(r.apaarId) + 2})`)]);
    else first.set(r.apaarId, i);
  });
  return out;
}

/**
 * Intake check. rows: [{i, course, academicYear, isSupernumerary}] (only candidate-valid rows).
 * approvedOf(course, year) -> number|undefined ; existingOf(course, year) -> current non-supernumerary count.
 * Supernumerary seats are excluded. Rows beyond remaining capacity are flagged (WARNING, still stored).
 */
function checkIntake({ rows, approvedOf, existingOf }) {
  const groups = new Map();
  for (const r of rows) {
    if (r.isSupernumerary) continue;
    const k = `${r.course}|${r.academicYear}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(r);
  }
  const out = [];
  for (const [k, list] of groups) {
    const [course, year] = k.split('|');
    const approved = approvedOf(course, year);
    if (approved === undefined) {
      list.forEach((r) => out.push([r.i, issue('OVER_INTAKE', 'WARNING', `No approved intake on record for ${course} (${year})`)]));
      continue;
    }
    const room = Math.max(0, approved - (existingOf(course, year) || 0));
    list.slice(room).forEach((r) => out.push([r.i, issue('OVER_INTAKE', 'WARNING', `Admission exceeds approved intake of ${approved} for ${course} (${year})`)]));
  }
  return out;
}

module.exports = { APAAR_RE, LEVEL_AGE, parseDate, normalizeRow, validateRecord, findFileDuplicates, checkIntake, issue, ageOn };
