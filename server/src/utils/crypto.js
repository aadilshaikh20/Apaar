const crypto = require('crypto');
const cfg = require('../config/env');

const KEY = Buffer.from(cfg.encKey, 'hex');
if (KEY.length !== 32) throw new Error('ENC_KEY must be 64 hex characters');

/** AES-256-GCM field encryption -> "iv:tag:ciphertext" (hex). */
const encrypt = (plain) => {
  if (plain === undefined || plain === null || plain === '') return plain;
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const enc = Buffer.concat([c.update(String(plain), 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString('hex')).join(':');
};
const decrypt = (v) => {
  if (!v || typeof v !== 'string' || v.split(':').length !== 3) return v;
  try {
    const [iv, tag, enc] = v.split(':').map((h) => Buffer.from(h, 'hex'));
    const d = crypto.createDecipheriv('aes-256-gcm', KEY, iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(enc), d.final()]).toString('utf8');
  } catch {
    return null;
  }
};
const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
/** Keyed hash: lets us match/cluster equal values without storing them in clear. */
const hmac = (s) => crypto.createHmac('sha256', cfg.hmacSecret).update(String(s)).digest('hex');
const randomToken = (n = 32) => crypto.randomBytes(n).toString('hex');
const safeEqual = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
/** Canonical SHA-256 over the fields that define a verifiable record. */
const recordHash = (s) =>
  sha256(JSON.stringify([s.apaarId, s.name, s.dob, String(s.institutionId), s.course, s.academicYear, s.enrolmentStatus]));

module.exports = { encrypt, decrypt, sha256, hmac, randomToken, safeEqual, recordHash };
