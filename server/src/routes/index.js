const router = require('express').Router();
const multer = require('multer');
const rateLimit = require('express-rate-limit');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const apiKey = require('../middleware/apiKey');
const S = require('../validators/schemas');
const auth = require('../controllers/authController');
const users = require('../controllers/userController');
const inst = require('../controllers/institutionController');
const stu = require('../controllers/studentController');
const issues = require('../controllers/issueController');
const dash = require('../controllers/dashboardController');
const ver = require('../controllers/verificationController');
const rep = require('../controllers/reportController');
const audit = require('../controllers/auditController');
const integ = require('../controllers/integrationController');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many attempts, slow down' } });
const publicLimiter = rateLimit({ windowMs: 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false });

const A = 'AICTE_ADMIN', I = 'INSTITUTION_ADMIN', V = 'VERIFIER', U = 'AUDITOR';

// ---- Auth
router.post('/auth/login', authLimiter, validate(S.login), auth.login);
router.post('/auth/refresh', authLimiter, validate(S.refresh), auth.refresh);
router.post('/auth/logout', auth.logout);
router.post('/auth/forgot-password', authLimiter, validate(S.forgot), auth.forgot);
router.post('/auth/reset-password', authLimiter, validate(S.reset), auth.reset);
router.get('/auth/me', authenticate, auth.me);

// ---- Public (QR verification + student-controlled consent)
router.get('/public/verify/:token', publicLimiter, ver.publicVerify);
router.post('/consent/grant', publicLimiter, validate(S.consentGrant), ver.grant);
router.post('/consent/revoke', publicLimiter, validate(S.consentRevoke), ver.revoke);
router.post('/consent/list', publicLimiter, validate(S.consentList), ver.consents);

// ---- External systems (API key)
router.post('/integration/students', apiKey, validate(S.integrationStudents), integ.upload);
router.get('/integration/students/:apaarId', apiKey, integ.status);

// ---- Authenticated area
router.use(authenticate);
router.post('/users', authorize(A), validate(S.userCreate), users.create);
router.get('/users', authorize(A), users.list);

router.get('/institutions', authorize(A, I, U), inst.list);
router.post('/institutions', authorize(A), validate(S.institutionCreate), inst.create);
router.get('/institutions/:id', authorize(A, I, U), inst.get);
router.put('/institutions/:id/courses', authorize(A, I), validate(S.courses), inst.setCourses);
router.put('/institutions/:id/webhook', authorize(A, I), validate(S.webhook), inst.setWebhook);
router.post('/institutions/:id/api-key', authorize(A, I), inst.createApiKey);

router.get('/students', authorize(A, I, U), stu.list);
router.post('/students', authorize(A, I), validate(S.student), stu.create);
router.get('/students/template', authorize(A, I), stu.template);
router.post('/students/bulk', authorize(A, I), upload.single('file'), stu.bulk);
router.get('/students/:id', authorize(A, I, U), stu.get);
router.put('/students/:id', authorize(A, I), validate(S.student), stu.update);
router.get('/students/:id/history', authorize(A, I, U), stu.history);
router.get('/students/:id/certificate', authorize(A, I), stu.certificate);

router.get('/issues', authorize(A, I, U), issues.list);
router.get('/issues/:id', authorize(A, I, U), issues.get);
router.patch('/issues/:id', authorize(A, I), validate(S.issueUpdate), issues.update);

router.get('/dashboard/aicte', authorize(A, U), dash.aicte);
router.get('/dashboard/risk', authorize(A, U), dash.risk);
router.get('/dashboard/institution', authorize(A, I, U), dash.institution);

router.post('/verification', authorize(V), validate(S.verification), ver.verify);
router.get('/verification', authorize(V, A, U), ver.list);

router.get('/reports/:type', authorize(A, I, U), rep.get);
router.get('/audit', authorize(A, U), audit.list);

module.exports = router;
