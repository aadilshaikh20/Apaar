const mongoose = require('mongoose');
const schema = new mongoose.Schema(
  {
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Institution', index: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student' },
    apaarId: String,
    row: Number,
    batchId: String,
    type: { type: String, required: true, index: true },
    severity: { type: String, enum: ['ERROR', 'WARNING'], required: true },
    message: { type: String, required: true },
    status: { type: String, enum: ['OPEN', 'RESOLVED', 'IGNORED'], default: 'OPEN', index: true },
    resolutionNote: String,
    resolvedBy: String,
    resolvedAt: Date,
  },
  { timestamps: true }
);
schema.index({ institutionId: 1, status: 1, createdAt: -1 });
module.exports = mongoose.model('ValidationIssue', schema);
