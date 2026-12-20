const mongoose = require('mongoose');
const { encrypt, decrypt, hmac, recordHash } = require('../utils/crypto');

// PII is encrypted at rest (AES-256-GCM) via setters/getters.
// NOTE: use document queries (not .lean()) whenever PII must be read.
const pii = { type: String, get: decrypt, set: encrypt };

const schema = new mongoose.Schema(
  {
    apaarId: { type: String, required: true, match: /^\d{12}$/, index: true },
    name: { ...pii, required: true },
    dob: { ...pii, required: true }, // ISO yyyy-mm-dd
    contact: pii,
    dobIdx: { type: String, index: true }, // keyed hash for duplicate-cluster detection
    contactIdx: { type: String, index: true },
    gender: { type: String, enum: ['MALE', 'FEMALE', 'OTHER'], required: true },
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Institution', required: true, index: true },
    course: { type: String, required: true },
    academicYear: { type: String, required: true },
    admissionCategory: { type: String, required: true },
    isNRI: { type: Boolean, default: false },
    isOCI: { type: Boolean, default: false },
    isForeignNational: { type: Boolean, default: false },
    isSupernumerary: { type: Boolean, default: false },
    enrolmentStatus: { type: String, enum: ['ACTIVE', 'WITHDRAWN', 'GRADUATED', 'TRANSFERRED'], default: 'ACTIVE' },
    consentStatus: { type: String, enum: ['NOT_REQUESTED', 'GRANTED', 'REVOKED'], default: 'NOT_REQUESTED' },
    recordHash: String,
    signature: String,
  },
  { timestamps: true }
);
// An APAAR ID may appear at several institutions (that is exactly the cross-institution
// duplicate we must be able to store and flag) but only once per institution.
schema.index({ apaarId: 1, institutionId: 1 }, { unique: true });
schema.index({ institutionId: 1, academicYear: 1, course: 1, enrolmentStatus: 1 });
schema.index({ createdAt: -1 });

schema.pre('save', function () {
  this.dobIdx = hmac(this.dob);
  this.contactIdx = this.contact ? hmac(this.contact) : undefined;
  this.recordHash = recordHash(this);
  this.signature = hmac(this.recordHash);
});
schema.set('toJSON', {
  getters: true,
  versionKey: false,
  transform: (_d, o) => { delete o.dobIdx; delete o.contactIdx; delete o.signature; delete o._id; return o; },
});
schema.set('toObject', { getters: false });
module.exports = mongoose.model('Student', schema);
