require('./config/mongoose');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const swaggerUi = require('swagger-ui-express');
const cfg = require('./config/env');
const spec = require('./config/swagger');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();
app.set('trust proxy', 1); // behind nginx / load balancer (HTTPS terminates there)
app.use(helmet());
app.use(cors({ origin: cfg.clientUrl, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(mongoSanitize());
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 600, standardHeaders: true, legacyHeaders: false }));
app.get('/health', (req, res) => res.json({ status: 'ok' }));
if (cfg.isProd) app.use((req, res, next) => (req.secure || req.headers['x-forwarded-proto'] === 'https' ? next() : res.status(426).json({ message: 'HTTPS required' })));

app.use('/api/docs', helmet({ contentSecurityPolicy: false }), swaggerUi.serve, swaggerUi.setup(spec));
app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);
module.exports = app;
