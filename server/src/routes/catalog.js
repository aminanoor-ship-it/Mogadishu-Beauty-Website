import { Router } from 'express';
import { one, query } from '../db.js';
import { HttpError, idParam } from '../http.js';

const router = Router();

const PROFESSIONAL = `SELECT p.user_id AS id, u.full_name AS name, p.photo, p.photo_tone AS tone, d.name AS district, d.parent AS districtParent,
    (SELECT GROUP_CONCAT(c.name ORDER BY c.sort_order SEPARATOR '|') FROM professional_categories pc
      JOIN categories c ON c.id = pc.category_id WHERE pc.professional_id = p.user_id) AS skills
  FROM professionals p JOIN users u ON u.id = p.user_id JOIN districts d ON d.id = p.district_id`;
const shape = (p) => ({ ...p, skills: p.skills ? p.skills.split('|') : [] });

router.get('/districts', async (_req, res) => res.json(await query('SELECT id, name FROM districts ORDER BY name')));

router.get('/categories', async (_req, res) =>
  res.json(await query('SELECT id, slug, name, skill_label AS skill, description, image FROM categories ORDER BY sort_order')));

router.get('/services', async (_req, res) => {
  const [categories, services, featured] = await Promise.all([
    query('SELECT id, slug, name, image FROM categories ORDER BY sort_order'),
    query('SELECT id, category_id, name, price, is_featured FROM services ORDER BY sort_order'),
    query(`SELECT pc.category_id, p.user_id AS id, u.full_name AS name, p.photo FROM professional_categories pc
      JOIN professionals p ON p.user_id = pc.professional_id JOIN users u ON u.id = p.user_id
      WHERE pc.featured_order IS NOT NULL ORDER BY pc.featured_order`),
  ]);
  res.json(categories.map((c) => {
    const own = services.filter((s) => s.category_id === c.id);
    return {
      ...c,
      services: own.map(({ id, name, price }) => ({ id, name, price })),
      from: own.length ? Math.min(...own.map((s) => s.price)) : null,
      featuredPrice: own.find((s) => s.is_featured)?.price ?? null,
      professionals: featured.filter((p) => p.category_id === c.id).map(({ id, name, photo }) => ({ id, name, photo })),
    };
  }));
});

router.get('/professionals', async (req, res) => {
  const { view, category } = req.query;
  if (category) {
    return res.json((await query(`${PROFESSIONAL}
      JOIN professional_categories f ON f.professional_id = p.user_id JOIN categories fc ON fc.id = f.category_id
      WHERE fc.slug = ? ORDER BY p.listed_order IS NULL, p.listed_order, p.user_id`, [String(category)])).map(shape));
  }
  const where = view === 'home' ? 'WHERE p.home_order IS NOT NULL ORDER BY p.home_order'
    : view === 'all' ? 'ORDER BY p.listed_order IS NULL, p.listed_order, p.user_id'
      : 'WHERE p.listed_order IS NOT NULL ORDER BY p.listed_order';
  res.json((await query(`${PROFESSIONAL} ${where}`)).map(shape));
});

router.get('/professionals/:id', async (req, res) => {
  const id = idParam(req);
  const pro = await one(`${PROFESSIONAL} WHERE p.user_id = ?`, [id]);
  if (!pro) throw new HttpError(404, 'Professional not found');
  const [contact, categories, prices, designs] = await Promise.all([
    one('SELECT email, phone FROM users WHERE id = ?', [id]),
    query('SELECT c.id, c.slug, c.name FROM professional_categories pc JOIN categories c ON c.id = pc.category_id WHERE pc.professional_id = ? ORDER BY c.sort_order', [id]),
    query('SELECT id, category_id AS categoryId, name, price FROM professional_prices WHERE professional_id = ? ORDER BY id', [id]),
    query('SELECT id, category_id AS categoryId, title, image, price FROM designs WHERE professional_id = ? ORDER BY id', [id]),
  ]);
  res.json({ ...shape(pro), ...contact, categories, prices, designs });
});

router.get('/designs/:id', async (req, res) => {
  const design = await one(`SELECT d.id, d.title, d.image, d.price, d.professional_id AS professionalId, u.full_name AS professional
    FROM designs d JOIN users u ON u.id = d.professional_id WHERE d.id = ?`, [idParam(req)]);
  if (!design) throw new HttpError(404, 'Design not found');
  res.json(design);
});

// Everything a customer can choose in the booking window
router.get('/booking-options', async (req, res) => {
  const where = [], params = [];
  if (req.query.category) { where.push('c.slug = ?'); params.push(String(req.query.category)); }
  if (req.query.professional) { where.push('pp.professional_id = ?'); params.push(Number(req.query.professional) || 0); }
  res.json(await query(`SELECT pp.id, pp.name, pp.price, c.name AS category, pp.professional_id AS professionalId, u.full_name AS professional
    FROM professional_prices pp JOIN categories c ON c.id = pp.category_id JOIN users u ON u.id = pp.professional_id
    LEFT JOIN professional_categories pc ON pc.professional_id = pp.professional_id AND pc.category_id = pp.category_id
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY pc.featured_order IS NULL, pc.featured_order, u.full_name, pp.id`, params));
});

export default router;
