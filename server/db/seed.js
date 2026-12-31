import bcrypt from 'bcryptjs';

const img = (name) => `/images/${name}.webp`;

const districts = [
  ['Madina', 'Wadajir'], ['Waaberi'], ['Hodan'], ['Karaan'], ['Hamar Weyne'], ['Abdiaziz'], ['Bondhere'],
  ['Daynile'], ['Dharkenley'], ['Hamar Jajab'], ['Heliwaa'], ['Howlwadaag'], ['Kahda'], ['Shangani'],
  ['Shibis'], ['Wardhigley'], ['Yaqshid'],
];

const categories = [
  { slug: 'henna', name: 'Henna', skill: 'Henna', text: 'Beautiful henna for hands and feet.',
    services: [['Full henna', 10, 1], ['Hand henna', 5], ['Leg henna', 5]] },
  { slug: 'makeup', name: 'Makeup', skill: 'Makeup', text: 'Beautiful makeup for any day.',
    services: [['Full makeup', 15, 1], ['Simple makeup', 5], ['Bridal makeup', 20]] },
  { slug: 'hair', name: 'Hair stylist', skill: 'Hair', text: 'Your hair, styled your way.',
    services: [['Hair styling', 10], ['Braids', 15], ['Hair wash', 5]] },
  { slug: 'skincare', name: 'Skincare', skill: 'Skincare', text: 'Care that makes your face shine.',
    services: [['Face care', 10], ['Hand care', 10], ['Body care', 20, 1]] },
];

// featured: { category: position on the Featured services card }
const professionals = [
  { name: 'Amina Noor', photo: 'rose', district: 'Madina', skills: ['henna', 'makeup'], listed: 1, home: 1, featured: { henna: 1, makeup: 1 } },
  { name: 'Amal', photo: 'navy', district: 'Waaberi', skills: ['skincare'], listed: 2 },
  { name: 'Amira', photo: 'olive', district: 'Hodan', skills: ['makeup'], listed: 3, featured: { makeup: 2 } },
  { name: 'Asiya Abrahim', photo: 'olive', district: 'Karaan', skills: ['makeup'], listed: 4 },
  { name: 'Nacima mahamud', photo: 'rose', district: 'Hamar Weyne', skills: ['henna'], listed: 5 },
  { name: 'Amal Yusuf', photo: 'navy', district: 'Hodan', skills: ['hair'], listed: 6 },
  { name: 'Ilhan omar', photo: 'rose', district: 'Waaberi', skills: ['skincare'], listed: 7 },
  { name: 'Sacdio Osman', photo: 'navy', district: 'Madina', skills: ['henna'], listed: 8 },
  { name: 'Salma', photo: 'olive', district: 'Karaan', skills: ['hair'], listed: 9 },
  { name: 'Nacima', photo: 'olive', district: 'Hodan', skills: ['makeup'], home: 2 },
  { name: 'Ilhan', photo: 'navy', district: 'Waaberi', skills: ['henna'], home: 3 },
  { name: 'Asma Ali', photo: 'olive', district: 'Hodan', skills: ['henna', 'makeup', 'skincare'], featured: { henna: 2, skincare: 2 } },
  { name: 'Maryan Ali', photo: 'navy', district: 'Shibis', skills: ['skincare'], featured: { skincare: 1 } },
  { name: 'Faiza Ibrahime', photo: 'rose', district: 'Madina', skills: ['henna', 'makeup', 'skincare'],
    email: 'faiza@gmail.com', phone: '0617770000',
    prices: [['henna', 'Simple henna', 15], ['henna', 'Full henna', 20], ['makeup', 'Simple makeup', 5],
      ['makeup', 'Full makeup', 10], ['skincare', 'Body care', 20], ['skincare', 'Face care', 10]],
    designs: [['skincare', 'Skincare design', 20], ['henna', 'Henna design', 15], ['makeup', 'Makeup design', 10]] },
];

const customers = ['Asma', 'Hodan', 'Fartun', 'Ifrah', 'Sahra', 'Naima'];

export async function seed(db, password) {
  const hash = await bcrypt.hash(password, 10);
  const insert = async (sql, params) => (await db.query(sql, params))[0].insertId;
  const addUser = (role, name, email, phone) => insert(
    'INSERT INTO users (role, full_name, email, phone, password_hash) VALUES (?,?,?,?,?)', [role, name, email, phone, hash]);

  const districtId = {}, categoryId = {};
  for (const [name, parent = null] of districts)
    districtId[name] = await insert('INSERT INTO districts (name, parent) VALUES (?,?)', [name, parent]);

  for (const [i, c] of categories.entries()) {
    categoryId[c.slug] = await insert(
      'INSERT INTO categories (slug, name, skill_label, description, image, sort_order) VALUES (?,?,?,?,?,?)',
      [c.slug, c.name, c.skill, c.text, img(c.slug), i]);
    for (const [j, [name, price, featured = 0]] of c.services.entries())
      await insert('INSERT INTO services (category_id, name, price, is_featured, sort_order) VALUES (?,?,?,?,?)',
        [categoryId[c.slug], name, price, featured, j]);
  }

  await addUser('admin', 'Admin', 'admin@mogadishubeauty.com', '0617700000');

  const proId = {};
  for (const [i, p] of professionals.entries()) {
    const slug = p.name.toLowerCase().replace(/\s+/g, '.');
    const id = proId[p.name] = await addUser('professional', p.name,
      p.email ?? `${slug}@example.com`, p.phone ?? `06155500${String(i + 1).padStart(2, '0')}`);
    await insert('INSERT INTO professionals (user_id, district_id, photo, photo_tone, listed_order, home_order) VALUES (?,?,?,?,?,?)',
      [id, districtId[p.district], img(`person-${p.photo}`), p.photo === 'rose' ? 'tan' : 'sand', p.listed ?? null, p.home ?? null]);
    for (const s of p.skills)
      await insert('INSERT INTO professional_categories (professional_id, category_id, featured_order) VALUES (?,?,?)',
        [id, categoryId[s], p.featured?.[s] ?? null]);

    const catalogue = p.skills.flatMap((s) => categories.find((c) => c.slug === s).services.map(([n, price]) => [s, n, price]));
    for (const [s, name, price] of p.prices ?? catalogue)
      await insert('INSERT INTO professional_prices (professional_id, category_id, name, price) VALUES (?,?,?,?)', [id, categoryId[s], name, price]);

    const gallery = p.designs ?? p.skills.map((s) => {
      const c = categories.find((x) => x.slug === s);
      return [s, `${c.skill} design`, c.services[0][1]];
    });
    for (const [s, title, price] of gallery)
      await insert('INSERT INTO designs (professional_id, category_id, title, image, price) VALUES (?,?,?,?,?)', [id, categoryId[s], title, img(s), price]);
  }

  const customerId = {};
  for (const [i, name] of customers.entries())
    customerId[name] = await addUser('customer', name, `${name.toLowerCase()}@gmail.com`, `06166600${String(i + 1).padStart(2, '0')}`);

  const bookings = [
    ['Amina Noor', 'henna', 'Bridal henna', 15, 3], ['Asma Ali', 'makeup', 'Bridal makeup', 20, 5], ['Amira', 'skincare', 'Hand care', 5, 7],
  ];
  for (const [pro, cat, name, price, days] of bookings)
    await insert(`INSERT INTO bookings (customer_id, professional_id, category_id, service_name, price, appointment_at)
      VALUES (?,?,?,?,?, DATE_ADD(CURDATE(), INTERVAL ? DAY) + INTERVAL 10 HOUR)`,
      [customerId.Asma, proId[pro], categoryId[cat], name, price, days]);
}
