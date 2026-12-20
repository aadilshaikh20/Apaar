require('dotenv').config();
const e = process.env;
const prod = e.NODE_ENV === 'production';
const need = (k, dev) => {
  if (e[k]) return e[k];
  if (prod) throw new Error(`Missing required env var ${k}`);
  return dev;
};
module.exports = {
  env: e.NODE_ENV || 'development',
  isProd: prod,
  port: Number(e.PORT) || 5000,
  mongoUri: need('MONGO_URI', 'mongodb://127.0.0.1:27017/apaar'),
  jwtAccessSecret: need('JWT_ACCESS_SECRET', 'dev-access-secret'),
  jwtRefreshSecret: need('JWT_REFRESH_SECRET', 'dev-refresh-secret'),
  verifySecret: need('VERIFY_SECRET', 'dev-verify-secret'),
  hmacSecret: need('HMAC_SECRET', 'dev-hmac-secret'),
  encKey: need('ENC_KEY', '0123456789abcdef'.repeat(4)),
  accessTtl: e.ACCESS_TTL || '15m',
  refreshTtl: e.REFRESH_TTL || '7d',
  clientUrl: e.CLIENT_URL || 'http://localhost:5173',
};
