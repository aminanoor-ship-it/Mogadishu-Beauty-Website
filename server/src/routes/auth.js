import crypto from 'node:crypto';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { config } from '../config.js';
import { one, query, transaction } from '../db.js';
import { endSession, publicUser, startSession } from '../auth.js';
import { HttpError, fields, friendlyDuplicate, parse } from '../http.js';
import { sendResetLink } from '../mail.js';

const router = Router();
const limit = (max, options) => rateLimit({
  windowMs: 15 * 60 * 1000, limit: max, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many attempts. Please wait 15 minutes and try again.' }, ...options,
});

const account = { name: fields.name, phone: fields.phone, email: fields.email, password: fields.password };
const registerSchema = z.discriminatedUnion('role', [
  z.object({ role: z.literal('customer'), ...account }),
  z.object({
    role: z.literal('professional'), ...account,
    skills: z.array(z.string()).min(1, 'Choose at least one skill'),
    districtId: z.coerce.number('Choose your district').int().positive('Choose your district'),
  }),
]);

router.post('/register', limit(20), async (req, res) => {
  const data = parse(registerSchema, req.body);
  const hash = await bcrypt.hash(data.password, 10);
  const id = await transaction(async (q) => {
    const { insertId } = await q('INSERT INTO users (role, full_name, email, phone, password_hash) VALUES (?,?,?,?,?)',
      [data.role, data.name, data.email, data.phone, hash]);
    if (data.role === 'professional') {
      const [district] = await q('SELECT id FROM districts WHERE id = ?', [data.districtId]);
      if (!district) throw new HttpError(400, 'Choose your district', 'districtId');
      const skills = await q('SELECT id FROM categories WHERE slug IN (?)', [data.skills]);
      if (!skills.length) throw new HttpError(400, 'Choose at least one skill', 'skills');
      await q('INSERT INTO professionals (user_id, district_id) VALUES (?,?)', [insertId, district.id]);
      await q('INSERT INTO professional_categories (professional_id, category_id) VALUES ?', [skills.map((s) => [insertId, s.id])]);
    }
    return insertId;
  }).catch((err) => { throw friendlyDuplicate(err); });
  const user = await one('SELECT * FROM users WHERE id = ?', [id]);
  startSession(res, user);
  res.status(201).json({ user: publicUser(user) });
});

// Compared against when no account matches, so response time does not reveal which emails exist
const dummyHash = bcrypt.hashSync(crypto.randomUUID(), 10);

router.post('/login', limit(10, { skipSuccessfulRequests: true }), async (req, res) => {
  const { login, password } = parse(z.object({
    login: fields.text('Email or phone number', 190), password: z.string('Password is required').min(1, 'Password is required'),
  }), req.body);
  const digits = login.replace(/\D/g, '').replace(/^252/, '0');
  const user = login.includes('@')
    ? await one('SELECT * FROM users WHERE email = ?', [login.toLowerCase()])
    : await one('SELECT * FROM users WHERE phone = ?', [digits]);
  const ok = await bcrypt.compare(password, user?.password_hash ?? dummyHash);
  if (!user || !ok) throw new HttpError(401, 'Wrong email, phone number or password');
  startSession(res, user);
  res.json({ user: publicUser(user) });
});

router.post('/logout', (_req, res) => { endSession(res); res.json({ ok: true }); });
router.get('/me', (req, res) => res.json({ user: req.user ? publicUser(req.user) : null }));

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

router.post('/forgot-password', limit(5), async (req, res) => {
  const { email } = parse(z.object({ email: fields.email }), req.body);
  const user = await one('SELECT id, email FROM users WHERE email = ?', [email]);
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    await query('DELETE FROM password_resets WHERE user_id = ? OR expires_at < UTC_TIMESTAMP()', [user.id]);
    await query('INSERT INTO password_resets VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL 1 HOUR)', [hashToken(token), user.id]);
    sendResetLink(user.email, `${config.appUrl}/reset-password?token=${token}`)
      .catch((err) => console.error('Could not send reset email:', err.message));
  }
  res.json({ ok: true });
});

router.post('/reset-password', limit(10), async (req, res) => {
  const { token, password } = parse(z.object({ token: z.string('This link is not valid'), password: fields.password }), req.body);
  const hash = await bcrypt.hash(password, 10);
  await transaction(async (q) => {
    const [row] = await q('SELECT user_id FROM password_resets WHERE token_hash = ? AND expires_at > UTC_TIMESTAMP() FOR UPDATE', [hashToken(token)]);
    if (!row) throw new HttpError(400, 'This link has expired. Please ask for a new one.');
    await q('UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?', [hash, row.user_id]);
    await q('DELETE FROM password_resets WHERE user_id = ?', [row.user_id]);
  });
  res.json({ ok: true });
});

export default router;
