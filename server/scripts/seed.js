/* Seeds realistic DUMMY data (no real people). Run: npm run seed */
const mongoose = require('mongoose');
const connect = require('../src/config/db');
const User = require('../src/models/User');
const Institution = require('../src/models/Institution');
const Student = require('../src/models/Student');
const Consent = require('../src/models/Consent');
const ValidationIssue = require('../src/models/ValidationIssue');
const AuditLog = require('../src/models/AuditLog');
const VerificationRequest = require('../src/models/VerificationRequest');
const { processRows } = require('../src/services/studentService');

const PASSWORD = 'Passw0rd123';
const YEARS = ['2022-23', '2023-24', '2024-25'];
const FIRST = ['Aarav', 'Diya', 'Rohan', 'Ananya', 'Kabir', 'Isha', 'Vihaan', 'Meera', 'Arjun', 'Sana', 'Dev', 'Nisha', 'Rahul', 'Priya', 'Karan', 'Tara', 'Imran', 'Kavya', 'Yash', 'Lakshmi'];
const LAST = ['Sharma', 'Patel', 'Iyer', 'Khan', 'Reddy', 'Das', 'Nair', 'Singh', 'Joshi', 'Menon', 'Gupta', 'Bose', 'Kulkarni', 'Mehta', 'Pillai'];
const COURSES = [
  { name: 'B.Tech Computer Engineering', level: 'UG', intake: 60, age: [18, 20] },
  { name: 'B.Tech Mechanical Engineering', level: 'UG', intake: 40, age: [18, 20] },
  { name: 'MCA', level: 'PG', intake: 30, age: [21, 25] },
  { name: 'Diploma in Civil Engineering', level: 'DIPLOMA', intake: 40, age: [16, 18] },
];
const INSTS = [
  { aicteId: '1-100001', name: 'Sahyadri Institute of Technology', state: 'Maharashtra' },
  { aicteId: '1-100002', name: 'Deccan College of Engineering', state: 'Karnataka' },
  { aicteId: '1-100003', name: 'Coromandel Technical University', state: 'Tamil Nadu' },   // over-intake + DOB cluster
  { aicteId: '1-100004', name: 'Gangetic Institute of Management', state: 'Uttar Pradesh' },
  { aicteId: '1-100005', name: 'Yamuna School of Engineering', state: 'Delhi' },            // enrolment spike
  { aicteId: '1-100006', name: 'Konkan Polytechnic', state: 'Maharashtra' },
];

const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (a) => a[rnd(0, a.length - 1)];
const used = new Set();
const apaarId = () => { let id; do { id = String(rnd(1, 9)) + String(rnd(0, 99999999999)).padStart(11, '0'); } while (used.has(id) || /^(\d)\1+$/.test(id)); used.add(id); return id; };
const startYear = (y) => +y.slice(0, 4);
const dob = (y, [lo, hi], fixed) => {
  if (fixed) return fixed;
  const d = new Date(Date.UTC(startYear(y) - rnd(lo, hi), rnd(0, 11), rnd(1, 28)));
  return d.toISOString().slice(0, 10);
};
const row = (c, y, extra = {}) => {
  const name = `${pick(FIRST)} ${pick(LAST)}`;
  return { apaarId: apaarId(), name, dob: dob(y, c.age), gender: pick(['MALE', 'FEMALE', 'FEMALE', 'MALE', 'OTHER']), course: c.name, academicYear: y,
    admissionCategory: pick(['GENERAL', 'OBC', 'SC', 'ST', 'EWS', 'GENERAL']), isNRI: false, isOCI: false, isForeignNational: false, isSupernumerary: false,
    enrolmentStatus: 'ACTIVE', contact: `${name.toLowerCase().replace(' ', '.')}${rnd(1, 999)}@example.edu`, ...extra };
};

(async () => {
  await connect();
  await Promise.all([User, Institution, Student, Consent, ValidationIssue, AuditLog, VerificationRequest].map((m) => m.deleteMany({})));
  const insts = [];
  for (const i of INSTS) insts.push(await Institution.create({ ...i, courses: YEARS.flatMap((y) => COURSES.map((c) => ({ name: c.name, level: c.level, year: y, approvedIntake: c.intake }))) }));

  const mk = async (name, email, role, extra = {}) => { const u = new User({ name, email, role, ...extra }); await u.setPassword(PASSWORD); return u.save(); };
  const aicte = await mk('AICTE Admin', 'admin@aicte.test', 'AICTE_ADMIN');
  await mk('Audit Officer', 'auditor@aicte.test', 'AUDITOR');
  const verifier = await mk('Neha Recruiter', 'verifier@employer.test', 'VERIFIER', { organisation: 'Demo Employer Pvt Ltd' });
  for (const inst of insts) await mk(`${inst.name} Admin`, `admin@${inst.aicteId.replace('1-', 'inst')}.test`, 'INSTITUTION_ADMIN', { institutionId: inst._id });

  const sharedIds = [];
  for (let k = 0; k < insts.length; k++) {
    const inst = insts[k];
    for (const y of YEARS) {
      const rows = [];
      for (const c of COURSES) {
        let n = Math.round(c.intake * (0.7 + Math.random() * 0.28));
        if (k === 2 && y === '2024-25') n = Math.round(c.intake * 1.45);          // over-intake
        if (k === 4 && y === '2024-25') n = Math.round(c.intake * 2.2);           // spike vs history
        for (let s = 0; s < n; s++) {
          const extra = {};
          if (k === 2 && y === '2024-25' && s < 12) extra.dob = '2006-01-01', extra.contact = 'admissions.desk@example.edu'; // identical DOB/contact cluster
          rows.push(row(c, y, extra));
        }
        if (s_sup(k, y)) rows.push(row(c, y, { isNRI: true, admissionCategory: 'NRI', isSupernumerary: true }));
      }
      if (k === 0 && y === '2024-25') sharedIds.push(...rows.slice(0, 3).map((r) => r.apaarId));
      if (k === 1 && y === '2024-25') sharedIds.forEach((id, j) => rows[j] && Object.assign(rows[j], { apaarId: id })); // active at two institutions
      if (y === '2024-25') rows.push({ ...row(COURSES[0], y), apaarId: '12345' }, { ...row(COURSES[0], y), dob: '31/02/2005' }, { ...row(COURSES[2], y), isNRI: true, isOCI: true });
      await processRows(rows, inst, { persist: true, user: aicte });
    }
    console.log(`seeded ${inst.name}`);
  }
  // demo consent for the verifier on one student
  const demo = await Student.findOne({ institutionId: insts[0]._id, academicYear: '2024-25' });
  await Consent.create({ apaarId: demo.apaarId, grantedTo: verifier._id, expiresAt: new Date(Date.now() + 30 * 864e5) });
  console.log('\nDone. Logins (password for all: ' + PASSWORD + '):');
  console.log('  AICTE admin : admin@aicte.test\n  Auditor     : auditor@aicte.test\n  Verifier    : verifier@employer.test\n  Inst admins : admin@inst100001.test ... admin@inst100006.test');
  console.log(`\nDemo verification: APAAR ${demo.apaarId}, DOB ${demo.dob} (verifier already has consent)`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });

function s_sup(k, y) { return y === '2024-25' && k % 2 === 0; }
