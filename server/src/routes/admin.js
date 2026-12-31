import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { requireRole } from '../auth.js';
import { HttpError, fields, friendlyDuplicate, idParam, parse } from '../http.js';
import { removeImage } from '../uploads.js';

const router = Router();
router.use(requireRole('admin'));

router.param('group', (req, _res, next, group) => {
  req.role = { customers: 'customer', professionals: 'professional' }[group];
  next(req.role ? undefined : new HttpError(404, 'Not found'));
});

router.get('/:group', async (req, res) => {
  const like = `%${String(req.query.q ?? '').trim().replace(/[\\%_]/g, '\\$&')}%`;
  res.json(await query('SELECT id, full_name AS name, email, phone FROM users WHERE role = ? AND (full_name LIKE ? OR email LIKE ?) ORDER BY id',
    [req.role, like, like]));
});

router.put('/:group/:id', async (req, res) => {
  const id = idParam(req);
  const u = parse(z.object({ name: fields.name, email: fields.email, phone: fields.phone }), req.body);
  const { affectedRows } = await query('UPDATE users SET full_name = ?, email = ?, phone = ? WHERE id = ? AND role = ?',
    [u.name, u.email, u.phone, id, req.role]).catch((err) => { throw friendlyDuplicate(err); });
  if (!affectedRows) throw new HttpError(404, 'Account not found');
  res.json({ ok: true });
});

router.delete('/:group/:id', async (req, res) => {
  const id = idParam(req);
  const images = await query('SELECT photo AS url FROM professionals WHERE user_id = ? UNION SELECT image FROM designs WHERE professional_id = ?', [id, id]);
  const { affectedRows } = await query('DELETE FROM users WHERE id = ? AND role = ?', [id, req.role]);
  if (!affectedRows) throw new HttpError(404, 'Account not found');
  await Promise.all(images.map((i) => removeImage(i.url)));
  res.json({ ok: true });
});

export default router;
