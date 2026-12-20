require('./mongoose');
const mongoose = require('mongoose');
const cfg = require('./env');
const logger = require('./logger');
mongoose.set('strictQuery', true);
module.exports = async (uri = cfg.mongoUri) => {
  await mongoose.connect(uri);
  logger.info('MongoDB connected');
};
