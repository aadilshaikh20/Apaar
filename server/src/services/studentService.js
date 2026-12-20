const Student = require('../models/Student');
const ValidationIssue = require('../models/ValidationIssue');
const engine = require('./validationEngine');
const apaar = require('./apaarAdapter');
const { logAudit } = require('./auditService');
const { emitUpdate } = require('./realtime');
const { notifyWebhook } = require('./webhookService');
const { randomToken } = require('../utils/crypto');
const logger = require('../config/logger');

const levelOf = (inst, r) => {
  const c = inst.courses.find((x) => x.name === r.course && x.year === r.academicYear) || inst.courses.find((x) => x.name === r.course);
  return c?.level;
};
const statusOf = (issues) => (issues.some((i) => i.severity === 'ERROR') ? 'ERROR' : issues.length ? 'WARNING' : 'OK');

const buildDoc = (r, institutionId) => ({
  apaarId: r.apaarId, name: r.name, dob: r.dob, contact: r.contact || undefined, gender: r.gender, institutionId,
  course: r.course, academicYear: r.academicYear, admissionCategory: r.admissionCategory,
  isNRI: r.isNRI, isOCI: r.isOCI, isForeignNational: r.isForeignNational, isSupernumerary: r.isSupernumerary,
  enrolmentStatus: r.enrolmentStatus,
});

/**
 * Full validation pipeline for a batch of raw rows:
 * normalise -> per-record rules -> in-file duplicates -> APAAR adapter -> DB duplicates
 * -> cross-institution enrolment -> intake check. ERROR rows are rejected; WARNING rows are
 * stored but flagged as ValidationIssues. With persist=false it is a dry-run preview.
 */
async function processRows(rawRows, institution, { persist = false, user = null, req = null } = {}) {
  const batchId = randomToken(8);
  const rows = rawRows.map(engine.normalizeRow);
  const report = rows.map((r, i) => ({ row: i + 2, apaarId: r.apaarId, issues: [] })); // +2 = spreadsheet row (header is row 1)
  const add = (i, x) => report[i].issues.push(x);

  rows.forEach((r, i) => engine.validateRecord(r, { level: levelOf(institution, r) }).forEach((x) => add(i, x)));
  engine.findFileDuplicates(rows).forEach(([i, x]) => add(i, x));

  await Promise.all(
    rows.map(async (r, i) => {
      if (!engine.APAAR_RE.test(r.apaarId)) return;
      try {
        const v = await apaar.verify(r.apaarId);
        if (!v.valid) add(i, engine.issue('INVALID_APAAR', 'ERROR', v.reason || 'APAAR ID failed verification'));
      } catch {
        add(i, engine.issue('APAAR_UNVERIFIED', 'WARNING', 'APAAR verification service unavailable; record accepted unverified'));
      }
    })
  );

  const ids = [...new Set(rows.map((r) => r.apaarId).filter(Boolean))];
  const existing = ids.length ? await Student.find({ apaarId: { $in: ids } }).select('apaarId institutionId enrolmentStatus').lean() : [];
  rows.forEach((r, i) => {
    const same = existing.filter((e) => e.apaarId === r.apaarId);
    if (same.some((e) => String(e.institutionId) === String(institution._id))) add(i, engine.issue('DUPLICATE_IN_DB', 'ERROR', 'APAAR ID already exists for this institution'));
    else if (r.enrolmentStatus === 'ACTIVE' && same.some((e) => e.enrolmentStatus === 'ACTIVE')) add(i, engine.issue('CROSS_INSTITUTION_ENROLMENT', 'WARNING', 'APAAR ID is already actively enrolled at another institution'));
  });

  const counts = await Student.aggregate([
    { $match: { institutionId: institution._id, enrolmentStatus: 'ACTIVE', isSupernumerary: false } },
    { $group: { _id: { c: '$course', y: '$academicYear' }, n: { $sum: 1 } } },
  ]);
  const existingMap = new Map(counts.map((c) => [`${c._id.c}|${c._id.y}`, c.n]));
  engine
    .checkIntake({
      rows: rows.map((r, i) => ({ i, course: r.course, academicYear: r.academicYear, isSupernumerary: r.isSupernumerary })).filter((x) => x.course && x.academicYear && statusOf(report[x.i].issues) !== 'ERROR' && rows[x.i].enrolmentStatus === 'ACTIVE'),
      approvedOf: (c, y) => institution.courses.find((x) => x.name === c && x.year === y)?.approvedIntake,
      existingOf: (c, y) => existingMap.get(`${c}|${y}`),
    })
    .forEach(([i, x]) => add(i, x));

  report.forEach((r) => (r.status = statusOf(r.issues)));
  const summary = {
    total: rows.length,
    ok: report.filter((r) => r.status === 'OK').length,
    warnings: report.filter((r) => r.status === 'WARNING').length,
    errors: report.filter((r) => r.status === 'ERROR').length,
  };
  if (!persist) return { batchId, dryRun: true, summary, rows: report };

  const accepted = report.map((r, i) => i).filter((i) => report[i].status !== 'ERROR');
  const created = accepted.length ? await Student.create(accepted.map((i) => buildDoc(rows[i], institution._id)), { ordered: false }) : [];
  const idByIndex = new Map(accepted.map((i, k) => [i, created[k]?._id]));
  const issueDocs = report.flatMap((r, i) =>
    r.issues.map((x) => ({ ...x, institutionId: institution._id, studentId: idByIndex.get(i), apaarId: r.apaarId || undefined, row: r.row, batchId }))
  );
  if (issueDocs.length) await ValidationIssue.insertMany(issueDocs);

  await logAudit({ req, user, action: 'STUDENT_UPLOAD', entity: 'Institution', entityId: institution._id, after: { batchId, ...summary } });
  emitUpdate(institution._id, { batchId });
  notifyWebhook(institution, { batchId, summary }).catch((e) => logger.warn(e.message));
  return { batchId, dryRun: false, summary: { ...summary, inserted: created.length }, rows: report };
}

module.exports = { processRows, levelOf, buildDoc, statusOf };
