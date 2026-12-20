const mongoose = require('mongoose');
const Institution = require('../models/Institution');
const Student = require('../models/Student');
const ValidationIssue = require('../models/ValidationIssue');
const { zScore, computeRisk } = require('./anomaly');

/** Approved intake vs actual (non-supernumerary, active) enrolment per institution/course/year. */
async function utilisation({ state, academicYear, institutionId } = {}) {
  const f = {};
  if (state) f.state = state;
  if (institutionId) f._id = new mongoose.Types.ObjectId(institutionId);
  const insts = await Institution.find(f).select('aicteId name state courses').lean();
  const byId = new Map(insts.map((i) => [String(i._id), i]));
  const match = { institutionId: { $in: insts.map((i) => i._id) }, enrolmentStatus: 'ACTIVE', isSupernumerary: false };
  if (academicYear) match.academicYear = academicYear;
  const counts = await Student.aggregate([{ $match: match }, { $group: { _id: { i: '$institutionId', c: '$course', y: '$academicYear' }, n: { $sum: 1 } } }]);
  const actual = new Map(counts.map((c) => [`${c._id.i}|${c._id.c}|${c._id.y}`, c.n]));
  const rows = [];
  const seen = new Set();
  for (const inst of insts) {
    for (const c of inst.courses) {
      if (academicYear && c.year !== academicYear) continue;
      const key = `${inst._id}|${c.name}|${c.year}`;
      seen.add(key);
      rows.push({ institutionId: String(inst._id), aicteId: inst.aicteId, institution: inst.name, state: inst.state, course: c.name, level: c.level, year: c.year, approved: c.approvedIntake, actual: actual.get(key) || 0 });
    }
  }
  for (const [key, n] of actual) {
    if (seen.has(key)) continue; // enrolment in a course with no approved intake
    const [i, course, year] = key.split('|');
    const inst = byId.get(i);
    rows.push({ institutionId: i, aicteId: inst.aicteId, institution: inst.name, state: inst.state, course, level: null, year, approved: 0, actual: n });
  }
  rows.forEach((r) => (r.over = Math.max(0, r.actual - r.approved)));
  return rows;
}

const clusterAgg = (field) =>
  Student.aggregate([
    { $match: { [field]: { $ne: null } } },
    { $group: { _id: { i: '$institutionId', k: `$${field}` }, n: { $sum: 1 } } },
    { $match: { n: { $gte: 5 } } },
    { $group: { _id: '$_id.i', clustered: { $sum: '$n' } } },
  ]);

/** Risk score per institution (rule-based + z-score + cluster detection). */
async function riskScores(opts = {}) {
  const util = await utilisation(opts);
  const insts = await Institution.find(opts.state ? { state: opts.state } : {}).select('aicteId name state').lean();
  if (opts.institutionId) insts.splice(0, insts.length, ...insts.filter((i) => String(i._id) === opts.institutionId));
  const [yearly, dobC, contactC, issues, totals] = await Promise.all([
    Student.aggregate([{ $group: { _id: { i: '$institutionId', y: '$academicYear' }, n: { $sum: 1 } } }]),
    clusterAgg('dobIdx'),
    clusterAgg('contactIdx'),
    ValidationIssue.aggregate([{ $match: { status: 'OPEN' } }, { $group: { _id: '$institutionId', n: { $sum: 1 } } }]),
    Student.aggregate([{ $group: { _id: '$institutionId', n: { $sum: 1 } } }]),
  ]);
  const toMap = (a, f = 'n') => new Map(a.map((x) => [String(x._id), x[f]]));
  const dob = toMap(dobC, 'clustered'), con = toMap(contactC, 'clustered'), iss = toMap(issues), tot = toMap(totals);
  return insts
    .map((inst) => {
      const id = String(inst._id);
      const mine = util.filter((u) => u.institutionId === id);
      const approved = mine.reduce((s, u) => s + u.approved, 0);
      const actual = mine.reduce((s, u) => s + u.actual, 0);
      const series = yearly.filter((y) => String(y._id.i) === id).sort((a, b) => a._id.y.localeCompare(b._id.y)).map((y) => y.n);
      const z = series.length >= 3 ? zScore(series[series.length - 1], series.slice(0, -1)) : 0;
      const total = tot.get(id) || 0;
      const risk = computeRisk({
        approved, actual, z,
        clusterShare: total ? Math.max(dob.get(id) || 0, con.get(id) || 0) / total : 0,
        openIssueRate: total ? (iss.get(id) || 0) / total : 0,
      });
      return { institutionId: id, aicteId: inst.aicteId, institution: inst.name, state: inst.state, approved, actual, zScore: +z.toFixed(2), ...risk };
    })
    .sort((a, b) => b.score - a.score);
}

async function aicteDashboard({ state, academicYear }) {
  const util = await utilisation({ state, academicYear });
  const instIds = [...new Set(util.map((u) => u.institutionId))].map((i) => new mongoose.Types.ObjectId(i));
  const sf = { institutionId: { $in: instIds } };
  const [students, trend, risk] = await Promise.all([
    Student.countDocuments(sf),
    Student.aggregate([{ $match: sf }, { $group: { _id: '$academicYear', n: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    riskScores({ state }),
  ]);
  const group = (key) => {
    const m = new Map();
    util.forEach((u) => { const g = m.get(u[key]) || { name: u[key], approved: 0, actual: 0 }; g.approved += u.approved; g.actual += u.actual; m.set(u[key], g); });
    return [...m.values()];
  };
  return {
    totals: {
      institutions: instIds.length,
      students,
      approvedIntake: util.reduce((s, u) => s + u.approved, 0),
      activeEnrolment: util.reduce((s, u) => s + u.actual, 0),
      overIntakeSeats: util.reduce((s, u) => s + u.over, 0),
    },
    byState: group('state'),
    byInstitution: group('institution').sort((a, b) => b.actual - a.actual).slice(0, 15),
    trend: trend.map((t) => ({ year: t._id, students: t.n })),
    overIntakeAlerts: util.filter((u) => u.over > 0).sort((a, b) => b.over - a.over).slice(0, 20),
    flagged: risk.filter((r) => r.level !== 'LOW').slice(0, 10),
  };
}

async function institutionDashboard(institutionId, academicYear) {
  const util = await utilisation({ institutionId, academicYear });
  const iid = new mongoose.Types.ObjectId(institutionId);
  const [students, issuesByType, openIssues, risk] = await Promise.all([
    Student.countDocuments({ institutionId: iid }),
    ValidationIssue.aggregate([{ $match: { institutionId: iid, status: 'OPEN' } }, { $group: { _id: '$type', n: { $sum: 1 } } }]),
    ValidationIssue.countDocuments({ institutionId: iid, status: 'OPEN' }),
    riskScores({ institutionId }),
  ]);
  const approved = util.reduce((s, u) => s + u.approved, 0);
  const actual = util.reduce((s, u) => s + u.actual, 0);
  return {
    totals: { students, approvedIntake: approved, activeEnrolment: actual, seatUtilisation: approved ? +((actual / approved) * 100).toFixed(1) : 0, openIssues },
    courses: util,
    issuesByType: issuesByType.map((x) => ({ type: x._id, count: x.n })),
    risk: risk[0] || null,
  };
}
module.exports = { utilisation, riskScores, aicteDashboard, institutionDashboard };
