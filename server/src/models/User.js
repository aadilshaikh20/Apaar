const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['AICTE_ADMIN', 'INSTITUTION_ADMIN', 'VERIFIER', 'AUDITOR'], required: true },
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Institution' },
    organisation: String,
    isActive: { type: Boolean, default: true },
    failedLogins: { type: Number, default: 0 },
    lockUntil: Date,
    refreshTokens: { type: [{ hash: String, expiresAt: Date }], select: false, default: [] },
    resetTokenHash: { type: String, select: false },
    resetExpires: Date,
  },
  { timestamps: true }
);
schema.methods.setPassword = async function (pw) {
  this.passwordHash = await bcrypt.hash(pw, 12);
};
schema.methods.checkPassword = function (pw) {
  return bcrypt.compare(pw, this.passwordHash);
};
schema.set('toJSON', {
  virtuals: true,
  transform: (_d, o) => {
    delete o.passwordHash; delete o.refreshTokens; delete o.resetTokenHash; delete o.__v;
    return o;
  },
});
module.exports = mongoose.model('User', schema);
