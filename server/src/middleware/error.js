const { ZodError } = require('zod');
const logger = require('../config/logger');
const AppError = require('../utils/AppError');

const notFound = (req, res, next) => next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({ message: 'Validation failed', issues: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) });
  }
  if (err.code === 11000) return res.status(409).json({ message: 'Duplicate record', details: err.keyValue });
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid identifier' });
  if (err.name === 'MulterError') return res.status(400).json({ message: err.message });
  const status = err.status || 500;
  if (status >= 500) logger.error(err.stack || err.message);
  res.status(status).json({ message: status >= 500 ? 'Internal server error' : err.message, ...(err.details && { details: err.details }) });
};
module.exports = { notFound, errorHandler };
