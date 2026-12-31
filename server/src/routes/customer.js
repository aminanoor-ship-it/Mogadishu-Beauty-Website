import { Router } from 'express';
import { z } from 'zod';
import { one, query } from '../db.js';
import { requireRole } from '../auth.js';
import { HttpError, fields, idParam, parse } from '../http.js';

const router = Router();

// "2026-12-30 09:30" as it is now in Mogadishu
const mogadishuNow = () => new Date().toLocaleString('sv-SE', { timeZone: 'Africa/Mogadishu' }).slice(0, 16);

const bookingSchema = z.object({
  priceId: fields.id.optional(),
  designId: fields.id.optional(),
  date: z.iso.date('Choose a date'),
  time: z.string('Choose a time').regex(/^(0[89]|1\d):(00|30)$|^20:00$/, 'Choose a time between 08:00 and 20:00'),
}).refine((b) => Boolean(b.priceId) !== Boolean(b.designId), 'Choose a service');

router.get('/bookings', requireRole('customer'), async (req, res) => {
  res.json(await query(`SELECT b.id, c.name AS type, c.image, b.service_name AS service, u.full_name AS professional, b.price, b.status,
      DATE_FORMAT(b.appointment_at, '%Y-%m-%dT%H:%i') AS appointmentAt
    FROM bookings b JOIN categories c ON c.id = b.category_id JOIN users u ON u.id = b.professional_id
    WHERE b.customer_id = ? AND b.status <> 'cancelled' ORDER BY b.appointment_at, b.id`, [req.user.id]));
});

router.post('/bookings', requireRole(), async (req, res) => {
  if (req.user.role !== 'customer') throw new HttpError(403, 'Only customer accounts can book. Please log in as a customer.');
  const { priceId, designId, date, time } = parse(bookingSchema, req.body);
  const at = `${date} ${time}`;
  if (at <= mogadishuNow()) throw new HttpError(400, 'Choose a time in the future', 'time');
  const item = priceId
    ? await one('SELECT professional_id, category_id, name, price FROM professional_prices WHERE id = ?', [priceId])
    : await one('SELECT professional_id, category_id, title AS name, price FROM designs WHERE id = ?', [designId]);
  if (!item) throw new HttpError(404, 'This service is no longer offered');
  try {
    const { insertId } = await query(`INSERT INTO bookings (customer_id, professional_id, category_id, service_name, price, appointment_at)
      VALUES (?,?,?,?,?,?)`, [req.user.id, item.professional_id, item.category_id, item.name, item.price, at]);
    res.status(201).json({ id: insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'That time is already booked. Please choose another.', 'time');
    throw err;
  }
});

router.post('/bookings/:id/cancel', requireRole('customer'), async (req, res) => {
  const { affectedRows } = await query("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND customer_id = ? AND status <> 'cancelled'",
    [idParam(req), req.user.id]);
  if (!affectedRows) throw new HttpError(404, 'Booking not found');
  res.json({ ok: true });
});

router.get('/favorites', requireRole(), async (req, res) => {
  const rows = await query('SELECT category_id, professional_id FROM favorites WHERE user_id = ?', [req.user.id]);
  res.json({
    category: rows.map((r) => r.category_id).filter(Boolean),
    professional: rows.map((r) => r.professional_id).filter(Boolean),
  });
});

const favoriteColumn = (req) => {
  const column = { category: 'category_id', professional: 'professional_id' }[req.params.kind];
  if (!column) throw new HttpError(404, 'Not found');
  return column;
};

router.put('/favorites/:kind/:id', requireRole(), async (req, res) => {
  const column = favoriteColumn(req);
  try {
    await query(`INSERT INTO favorites (user_id, ${column}) VALUES (?,?) ON DUPLICATE KEY UPDATE user_id = user_id`, [req.user.id, idParam(req)]);
  } catch (err) {
    if (err.code === 'ER_NO_REFERENCED_ROW_2') throw new HttpError(404, 'Not found');
    throw err;
  }
  res.json({ ok: true });
});

router.delete('/favorites/:kind/:id', requireRole(), async (req, res) => {
  await query(`DELETE FROM favorites WHERE user_id = ? AND ${favoriteColumn(req)} = ?`, [req.user.id, idParam(req)]);
  res.json({ ok: true });
});

export default router;
