const asyncHandler = require('../utils/asyncHandler');
const reports = require('../services/reportService');
const { institutionScope } = require('../middleware/auth');

exports.get = asyncHandler(async (req, res) => {
  const filters = { state: req.query.state, academicYear: req.query.academicYear, institutionId: institutionScope(req) || undefined };
  const r = await reports.build(req.params.type, filters);
  const name = `${req.params.type}-report`;
  if (req.query.format === 'xlsx') {
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${name}.xlsx"`);
    return res.send(reports.toXlsx(r));
  }
  if (req.query.format === 'pdf') {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${name}.pdf"`);
    return reports.streamPdf(r, res);
  }
  res.json({ title: r.title, columns: r.cols.map(([key, label]) => ({ key, label })), rows: r.rows });
});
