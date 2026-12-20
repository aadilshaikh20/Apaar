const XLSX = require('xlsx');
const PDFDocument = require('pdfkit');
const { utilisation, riskScores } = require('./analyticsService');
const AppError = require('../utils/AppError');

const DEFS = {
  enrolment: {
    title: 'Intake vs Enrolment Report',
    load: (f) => utilisation(f),
    cols: [['aicteId', 'AICTE ID'], ['institution', 'Institution'], ['state', 'State'], ['course', 'Course'], ['year', 'Year'], ['approved', 'Approved intake'], ['actual', 'Active enrolment'], ['over', 'Over intake']],
  },
  risk: {
    title: 'Institution Risk Report',
    load: async (f) => (await riskScores(f)).map((r) => ({ ...r, reasons: r.reasons.join('; ') })),
    cols: [['aicteId', 'AICTE ID'], ['institution', 'Institution'], ['state', 'State'], ['approved', 'Approved'], ['actual', 'Actual'], ['zScore', 'z-score'], ['score', 'Risk score'], ['level', 'Level'], ['reasons', 'Reasons']],
  },
};

async function build(type, filters) {
  const d = DEFS[type];
  if (!d) throw new AppError(`Unknown report type. Use: ${Object.keys(DEFS).join(', ')}`, 400);
  return { title: d.title, cols: d.cols, rows: await d.load(filters) };
}
const toXlsx = ({ title, cols, rows }) => {
  const ws = XLSX.utils.json_to_sheet(rows.map((r) => Object.fromEntries(cols.map(([k, h]) => [h, r[k]]))));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, title.slice(0, 31));
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
};
function streamPdf({ title, cols, rows }, res) {
  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 36 });
  doc.pipe(res);
  doc.fontSize(16).text(title).fontSize(8).fillColor('#555').text(`Generated ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`).fillColor('#000').moveDown();
  const w = (doc.page.width - 72) / cols.length;
  const line = (vals, bold) => {
    const y = doc.y;
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(7);
    vals.forEach((v, i) => doc.text(String(v ?? ''), 36 + i * w, y, { width: w - 4, height: 22, ellipsis: true }));
    doc.y = y + 24;
    if (doc.y > doc.page.height - 60) doc.addPage();
  };
  line(cols.map((c) => c[1]), true);
  rows.slice(0, 500).forEach((r) => line(cols.map(([k]) => r[k])));
  doc.end();
}
module.exports = { build, toXlsx, streamPdf };
