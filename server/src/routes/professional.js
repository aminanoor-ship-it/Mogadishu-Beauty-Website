import { Router } from 'express';
import { z } from 'zod';
import { one, query, transaction } from '../db.js';
import { requireRole } from '../auth.js';
import { HttpError, fields, friendlyDuplicate, idParam, parse } from '../http.js';
import { readImage, removeImage, saveImage } from '../uploads.js';

const router = Router();
router.use(requireRole('professional'));

router.put('/profile', async (req, res) => {
  const data = parse(z.object({
    name: fields.name, phone: fields.phone, email: fields.email,
    districtId: fields.id, skills: z.array(z.string()).min(1, 'Choose at least one skill'),
  }), req.body);
  await transaction(async (q) => {
    const [district] = await q('SELECT id FROM districts WHERE id = ?', [data.districtId]);
    if (!district) throw new HttpError(400, 'Choose your district', 'districtId');
    const skills = await q('SELECT id FROM categories WHERE slug IN (?)', [data.skills]);
    if (!skills.length) throw new HttpError(400, 'Choose at least one skill', 'skills');
    const ids = skills.map((s) => s.id);
    await q('UPDATE users SET full_name = ?, phone = ?, email = ? WHERE id = ?', [data.name, data.phone, data.email, req.user.id]);
    await q('UPDATE professionals SET district_id = ? WHERE user_id = ?', [district.id, req.user.id]);
    await q('DELETE FROM professional_categories WHERE professional_id = ? AND category_id NOT IN (?)', [req.user.id, ids]);
    await q('INSERT IGNORE INTO professional_categories (professional_id, category_id) VALUES ?', [ids.map((id) => [req.user.id, id])]);
    await q('DELETE FROM professional_prices WHERE professional_id = ? AND category_id NOT IN (?)', [req.user.id, ids]);
  }).catch((err) => { throw friendlyDuplicate(err); });
  res.json({ ok: true });
});

router.post('/photo', readImage, async (req, res) => {
  const photo = await saveImage(req.file);
  const old = await one('SELECT photo FROM professionals WHERE user_id = ?', [req.user.id]);
  await query('UPDATE professionals SET photo = ? WHERE user_id = ?', [photo, req.user.id]);
  await removeImage(old.photo);
  res.json({ photo });
});

const ownSkill = async (userId, categoryId) => {
  if (!await one('SELECT 1 FROM professional_categories WHERE professional_id = ? AND category_id = ?', [userId, categoryId]))
    throw new HttpError(400, 'Choose one of your skills', 'categoryId');
};

router.post('/prices', async (req, res) => {
  const p = parse(z.object({ categoryId: fields.id, name: fields.text('Service name', 80), price: fields.price }), req.body);
  await ownSkill(req.user.id, p.categoryId);
  const { insertId } = await query('INSERT INTO professional_prices (professional_id, category_id, name, price) VALUES (?,?,?,?)',
    [req.user.id, p.categoryId, p.name, p.price]);
  res.status(201).json({ id: insertId });
});

router.delete('/prices/:id', async (req, res) => {
  const { affectedRows } = await query('DELETE FROM professional_prices WHERE id = ? AND professional_id = ?', [idParam(req), req.user.id]);
  if (!affectedRows) throw new HttpError(404, 'Price not found');
  res.json({ ok: true });
});

router.post('/designs', readImage, async (req, res) => {
  const d = parse(z.object({ categoryId: fields.id, title: fields.text('Title', 80), price: fields.price }), req.body);
  await ownSkill(req.user.id, d.categoryId);
  const image = await saveImage(req.file);
  const { insertId } = await query('INSERT INTO designs (professional_id, category_id, title, image, price) VALUES (?,?,?,?,?)',
    [req.user.id, d.categoryId, d.title, image, d.price]);
  res.status(201).json({ id: insertId });
});

router.delete('/designs/:id', async (req, res) => {
  const design = await one('SELECT id, image FROM designs WHERE id = ? AND professional_id = ?', [idParam(req), req.user.id]);
  if (!design) throw new HttpError(404, 'Design not found');
  await query('DELETE FROM designs WHERE id = ?', [design.id]);
  await removeImage(design.image);
  res.json({ ok: true });
});

router.get('/bookings', async (req, res) => {
  res.json(await query(`SELECT b.id, b.service_name AS service, b.price, b.status, u.full_name AS customer, u.phone,
      DATE_FORMAT(b.appointment_at, '%Y-%m-%dT%H:%i') AS appointmentAt
    FROM bookings b JOIN users u ON u.id = b.customer_id
    WHERE b.professional_id = ? AND b.status IN ('pending','confirmed') ORDER BY b.appointment_at`, [req.user.id]));
});

router.put('/bookings/:id', async (req, res) => {
  const { status } = parse(z.object({ status: z.enum(['confirmed', 'declined'], 'Choose accept or decline') }), req.body);
  const { affectedRows } = await query("UPDATE bookings SET status = ? WHERE id = ? AND professional_id = ? AND status IN ('pending','confirmed')",
    [status, idParam(req), req.user.id]);
  if (!affectedRows) throw new HttpError(404, 'Booking not found');
  res.json({ ok: true });
});

export default router;
