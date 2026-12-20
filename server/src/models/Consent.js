const mongoose = require('mongoose');
const schema = new mongoose.Schema(
  {
    apaarId: { type: String, required: true, index: true },
    grantedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    scope: { type: [String], default: ['VERIFY'] },
    expiresAt: { type: Date, required: true },
    revoked: { type: Boolean, default: false },
    revokedAt: Date,
  },
  { timestamps: true }
);
schema.index({ apaarId: 1, grantedTo: 1, revoked: 1, expiresAt: 1 });
module.exports = mongoose.model('Consent', schema);
