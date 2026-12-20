const mongoose = require('mongoose');
const schema = new mongoose.Schema(
  {
    verifier: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    apaarId: { type: String, required: true },
    purpose: { type: String, required: true },
    outcome: { type: String, enum: ['VERIFIED', 'NOT_FOUND', 'DENIED_NO_CONSENT', 'RECORD_INVALID'], required: true },
    fieldsReturned: [String],
    ip: String,
  },
  { timestamps: true }
);
schema.index({ createdAt: -1 });
module.exports = mongoose.model('VerificationRequest', schema);
