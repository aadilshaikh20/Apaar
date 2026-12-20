const e = require('../src/services/validationEngine');
const { zScore, computeRisk } = require('../src/services/anomaly');

const base = {
  apaarId: '123456789012', name: 'Asha Verma', dob: '2005-08-14', gender: 'FEMALE', course: 'B.Tech CSE', academicYear: '2024-25',
  admissionCategory: 'GENERAL', isNRI: false, isOCI: false, isForeignNational: false, isSupernumerary: false, enrolmentStatus: 'ACTIVE',
};
const types = (r, o) => e.validateRecord({ ...base, ...r }, { now: new Date('2025-01-10'), ...o }).map((i) => i.type + ':' + i.severity);

describe('validateRecord', () => {
  test('clean record has no issues', () => expect(types({}, { level: 'UG' })).toEqual([]));
  test('APAAR must be 12 digits', () => expect(types({ apaarId: '12345' })).toContain('INVALID_APAAR:ERROR'));
  test('missing mandatory fields', () => expect(types({ name: '', course: '' }).filter((t) => t.startsWith('MISSING_FIELD'))).toHaveLength(2));
  test('invalid and future dates', () => {
    const bad = e.normalizeRow({ ...base, dob: '31/02/2005' });
    expect(e.validateRecord(bad).map((i) => i.type)).toContain('INVALID_DATE');
    expect(types({ dob: '2030-01-01' })).toContain('INVALID_DATE:ERROR');
  });
  test('age vs course level', () => {
    expect(types({ dob: '1980-01-01' }, { level: 'UG' })).toContain('INCONSISTENT_DATA:WARNING');
    expect(types({ dob: '2005-08-14' }, { level: 'PG' })).toContain('INCONSISTENT_DATA:WARNING');
  });
  test('NRI/OCI/FN conflicts', () => {
    expect(types({ isNRI: true, isOCI: true })).toContain('INCONSISTENT_DATA:ERROR');
    expect(types({ isSupernumerary: true })).toContain('INCONSISTENT_DATA:WARNING');
  });
  test('academic year format', () => expect(types({ academicYear: '2024-27' })).toContain('INCONSISTENT_DATA:ERROR'));
});

describe('normalizeRow / parseDate', () => {
  test('parses multiple date formats', () => {
    expect(e.parseDate('14/08/2005')).toBe('2005-08-14');
    expect(e.parseDate('2005-8-4')).toBe('2005-08-04');
    expect(e.parseDate('nope')).toBeNull();
  });
  test('coerces booleans and strips APAAR separators', () => {
    const r = e.normalizeRow({ ...base, apaarId: '1234-5678-9012', isNRI: 'Yes' });
    expect(r.apaarId).toBe('123456789012');
    expect(r.isNRI).toBe(true);
  });
});

describe('findFileDuplicates', () => {
  test('flags every repeat after the first', () => {
    const rows = ['1', '2', '1', '1'].map((x) => ({ apaarId: x.repeat(12) }));
    expect(e.findFileDuplicates(rows).map(([i]) => i)).toEqual([2, 3]);
  });
});

describe('checkIntake', () => {
  const rows = (n, extra = {}) => Array.from({ length: n }, (_, i) => ({ i, course: 'MCA', academicYear: '2024-25', isSupernumerary: false, ...extra }));
  test('flags admissions beyond remaining capacity', () => {
    const out = e.checkIntake({ rows: rows(3), approvedOf: () => 2, existingOf: () => 1 });
    expect(out.map(([i]) => i)).toEqual([1, 2]);
  });
  test('supernumerary seats are excluded', () => {
    expect(e.checkIntake({ rows: rows(5, { isSupernumerary: true }), approvedOf: () => 1, existingOf: () => 1 })).toEqual([]);
  });
  test('course with no approved intake is flagged', () => {
    expect(e.checkIntake({ rows: rows(1), approvedOf: () => undefined, existingOf: () => 0 })).toHaveLength(1);
  });
});

describe('anomaly detection', () => {
  test('zScore detects a spike', () => expect(zScore(300, [100, 110, 95, 105])).toBeGreaterThan(3));
  test('zScore is 0 with too little history', () => expect(zScore(10, [5])).toBe(0));
  test('computeRisk escalates with over-intake and clusters', () => {
    const low = computeRisk({ approved: 100, actual: 90 });
    const high = computeRisk({ approved: 100, actual: 160, z: 3, clusterShare: 0.2, openIssueRate: 0.2 });
    expect(low.level).toBe('LOW');
    expect(high.level).toBe('HIGH');
    expect(high.reasons.length).toBeGreaterThanOrEqual(3);
  });
});
