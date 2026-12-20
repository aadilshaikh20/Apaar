const mongoose = require('mongoose');
const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    userEmail: String,
    action: { type: String, required: true, index: true },
    entity: { type: String, index: true },
    entityId: String,
    before: mongoose.Schema.Types.Mixed,
    after: mongoose.Schema.Types.Mixed,
    ip: String,
  },
  { timestamps: { createdAt: 'timestamp', updatedAt: false } }
);
schema.index({ entity: 1, entityId: 1, timestamp: -1 });
schema.index({ timestamp: -1 });
module.exports = mongoose.model('AuditLog', schema);
