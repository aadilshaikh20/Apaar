const asyncHandler = require('../utils/asyncHandler');
const Student = require('../models/Student');
const AppError = require('../utils/AppError');
const { processRows } = require('../services/studentService');

exports.upload = asyncHandler(async (req, res) => {
  const dry = req.query.dryRun === 'true';
  res.status(dry ? 200 : 201).json(await processRows(req.body.students, req.institution, { persist: !dry, req }));
});
exports.status = asyncHandler(async (req, res) => {
  const s = await Student.findOne({ apaarId: req.params.apaarId, institutionId: req.institution._id });
  if (!s) throw new AppError('Not found', 404);
  res.json({ apaarId: s.apaarId, enrolmentStatus: s.enrolmentStatus, academicYear: s.academicYear, course: s.course, recordHash: s.recordHash });
});
