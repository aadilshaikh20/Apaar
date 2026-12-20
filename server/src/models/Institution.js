const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    level: { type: String, enum: ['DIPLOMA', 'UG', 'PG', 'PHD'], required: true },
    year: { type: String, required: true, match: /^\d{4}-\d{2}$/ }, // academic year e.g. 2024-25
    approvedIntake: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);
const schema = new mongoose.Schema(
  {
    aicteId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    state: { type: String, required: true, index: true },
    courses: [courseSchema],
    apiKeyHash: { type: String, select: false },
    webhookUrl: String,
  },
  { timestamps: true }
);
schema.set('toJSON', { virtuals: true, transform: (_d, o) => { delete o.apiKeyHash; delete o.__v; return o; } });
module.exports = mongoose.model('Institution', schema);
