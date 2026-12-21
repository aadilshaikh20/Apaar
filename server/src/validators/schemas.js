const { z } = require('zod');
const cfg = require('../config/env');

const password = z.string().min(8, 'Password must be at least 8 characters').regex(/[A-Za-z]/, 'Needs a letter').regex(/\d/, 'Needs a digit');
const roles = ['AICTE_ADMIN', 'INSTITUTION_ADMIN', 'VERIFIER', 'AUDITOR'];
const course = z.object({
  name: z.string().min(2), level: z.enum(['DIPLOMA', 'UG', 'PG', 'PHD']),
  year: z.string().regex(/^\d{4}-\d{2}$/, 'Use 2024-25'), approvedIntake: z.number().int().min(0),
});
const url = z.string().url().refine((u) => !cfg.isProd || u.startsWith('https://'), 'Webhook must use https in production');

module.exports = {
  login: z.object({ email: z.string().email(), password: z.string().min(1) }),
  refresh: z.object({ refreshToken: z.string().min(10) }),
  forgot: z.object({ email: z.string().email() }),
  reset: z.object({ token: z.string().min(10), password }),
  userCreate: z.object({ name: z.string().min(2), email: z.string().email(), password, role: z.enum(roles), institutionId: z.string().optional(), organisation: z.string().optional() })
    .refine((u) => u.role !== 'INSTITUTION_ADMIN' || u.institutionId, { message: 'institutionId required for INSTITUTION_ADMIN', path: ['institutionId'] }),
  institutionCreate: z.object({ aicteId: z.string().min(3), name: z.string().min(3), state: z.string().min(2), courses: z.array(course).default([]) }),
  courses: z.object({ courses: z.array(course) }),
  webhook: z.object({ webhookUrl: url.or(z.literal('')) }),
  student: z.object({}).passthrough(), // field-level rules live in the validation engine
  verification: z.object({ apaarId: z.string().regex(/^\d{12}$/, 'APAAR ID must be 12 digits'), purpose: z.string().min(5, 'State the purpose (min 5 chars)') }),
  consentGrant: z.object({ apaarId: z.string().regex(/^\d{12}$/), dob: z.string().min(8), verifierEmail: z.string().email(), days: z.number().int().min(1).max(365).default(30) }),
  consentRevoke: z.object({ apaarId: z.string().regex(/^\d{12}$/), dob: z.string().min(8), consentId: z.string().optional() }),
  consentList: z.object({ apaarId: z.string().regex(/^\d{12}$/), dob: z.string().min(8) }),
  issueUpdate: z.object({ status: z.enum(['OPEN', 'RESOLVED', 'IGNORED']), note: z.string().min(5, 'Write a note (at least 5 characters)').max(500).optional() })
    .refine((v) => v.status === 'OPEN' || v.note, { message: 'A note is required when resolving or ignoring', path: ['note'] }),
  integrationStudents: z.object({ students: z.array(z.object({}).passthrough()).min(1).max(5000) }),
};
