const { parse } = require('csv-parse/sync');
const XLSX = require('xlsx');
const AppError = require('./AppError');

const COLUMNS = ['apaarId', 'name', 'dob', 'gender', 'course', 'academicYear', 'admissionCategory', 'isNRI', 'isOCI', 'isForeignNational', 'isSupernumerary', 'enrolmentStatus', 'contact'];
const CANON = Object.fromEntries(COLUMNS.map((c) => [c.toLowerCase(), c]));

const canonical = (row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [CANON[String(k).trim().toLowerCase()] || k, v]));

function parseUpload(file) {
  const name = file.originalname.toLowerCase();
  try {
    if (name.endsWith('.csv')) return parse(file.buffer, { columns: true, skip_empty_lines: true, trim: true, bom: true }).map(canonical);
    if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
      const wb = XLSX.read(file.buffer, { type: 'buffer' });
      return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { raw: false, defval: '' }).map(canonical);
    }
  } catch (e) {
    throw new AppError(`Could not read file: ${e.message}`, 400);
  }
  throw new AppError('Only .csv, .xlsx or .xls files are accepted', 400);
}
const templateCsv = () =>
  COLUMNS.join(',') + '\n' + '123456789012,Asha Verma,2005-08-14,FEMALE,B.Tech Computer Engineering,2024-25,GENERAL,false,false,false,false,ACTIVE,asha@example.com\n';

module.exports = { parseUpload, templateCsv, COLUMNS };
