const http = require('http');
const cfg = require('./config/env');
const logger = require('./config/logger');
const connect = require('./config/db');
const app = require('./app');
const realtime = require('./services/realtime');

(async () => {
  await connect();
  const server = http.createServer(app);
  realtime.init(server);
  server.listen(cfg.port, () => logger.info(`API on :${cfg.port}  (docs: /api/docs)`));
  const stop = () => server.close(() => process.exit(0));
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
})().catch((e) => { logger.error(e.stack); process.exit(1); });
