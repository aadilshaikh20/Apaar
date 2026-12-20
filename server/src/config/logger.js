const winston = require('winston');
const cfg = require('./env');
module.exports = winston.createLogger({
  level: cfg.env === 'test' ? 'error' : 'info',
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports: [new winston.transports.Console(), new winston.transports.File({ filename: 'logs/app.log', maxsize: 5e6, maxFiles: 3 })],
});
