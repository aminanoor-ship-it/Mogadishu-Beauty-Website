// Runs against its own database (<DB_NAME>_test), which is rebuilt every time.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';

let server, base, config, pool;

before(async () => {
  process.env.JWT_SECRET ||= 'test-only';
  ({ config } = await import('../src/config.js'));
  config.db.database += '_test';
  const { setupDatabase } = await import('../db/setup.js');
  await setupDatabase({ reset: true });
  const { app } = await import('../src/app.js');
  ({ pool } = await import('../src/db.js'));
  await new Promise((done) => { server = app.listen(0, '127.0.0.1', done); });
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(async () => { server?.close(); await pool?.end(); });

function client() {
  let cookie = '';
  return async (method, url, body) => {
    const form = body instanceof FormData;
    const res = await fetch(base + url, {
      method, headers: { cookie, ...(body && !form && { 'content-type': 'application/json' }) },
      body: form ? body : body && JSON.stringify(body),
    });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: res.status, body: await res.json() };
  };
}
const login = async (who) => {
  const c = client();
  assert.equal((await c('POST', '/auth/login', { login: who, password: config.seedPassword })).status, 200);
  return c;
};
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

test('catalogue matches the design', async () => {
  const c = client();
  const { body: services } = await c('GET', '/services');
  const henna = services.find((s) => s.slug === 'henna');
  assert.equal(henna.featuredPrice, 10);
  assert.equal(henna.from, 5);
  assert.deepEqual(henna.professionals.map((p) => p.name), ['Amina Noor', 'Asma Ali']);
  assert.equal((await c('GET', '/professionals')).body.length, 9);
  assert.deepEqual((await c('GET', '/professionals?view=home')).body.map((p) => p.name), ['Amina Noor', 'Nacima', 'Ilhan']);
  assert.equal((await c('GET', '/professionals?view=all')).body.length, 14);
  assert.deepEqual((await c('GET', '/professionals?category=hair')).body.map((p) => p.name), ['Amal Yusuf', 'Salma']);
});

test('register validates, signs in and rejects duplicates', async () => {
  const c = client();
  const person = { role: 'customer', name: 'Test', phone: '061 123 4567', email: 'T@Example.com', password: 'long enough' };
  assert.equal((await c('POST', '/auth/register', { ...person, password: 'short' })).body.field, 'password');
  assert.equal((await c('POST', '/auth/register', { ...person, role: 'admin' })).status, 400);
  assert.equal((await c('POST', '/auth/register', person)).status, 201);
  assert.equal((await c('GET', '/auth/me')).body.user.email, 't@example.com');
  assert.equal((await client()('POST', '/auth/register', { ...person, phone: '0610000009' })).body.field, 'email');
  assert.equal((await client()('POST', '/auth/register', { ...person, email: 'b@example.com' })).body.field, 'phone');
  assert.equal((await client()('POST', '/auth/login', { login: '+252 61 123 4567', password: person.password })).status, 200);
  assert.equal((await client()('POST', '/auth/login', { login: 't@example.com', password: 'wrong' })).status, 401);
});

test('book, refuse the same slot, cancel, free the slot', async () => {
  const a = await login('asma@gmail.com'), b = await login('hodan@gmail.com');
  assert.deepEqual((await a('GET', '/bookings')).body.map((x) => [x.type, x.professional, x.price]),
    [['Henna', 'Amina Noor', 15], ['Makeup', 'Asma Ali', 20], ['Skincare', 'Amira', 5]]);
  const [option] = (await a('GET', '/booking-options?category=hair')).body;
  const slot = { priceId: option.id, date: day(10), time: '09:30' };
  assert.equal((await client()('POST', '/bookings', slot)).status, 401);
  assert.equal((await a('POST', '/bookings', { ...slot, date: day(-2) })).status, 400);
  assert.equal((await a('POST', '/bookings', { ...slot, designId: 1 })).status, 400);
  const both = await Promise.all([a('POST', '/bookings', slot), b('POST', '/bookings', slot)]);
  assert.deepEqual(both.map((r) => r.status).sort(), [201, 409]);
  const [winner, loser] = both[0].status === 201 ? [a, b] : [b, a];
  const { id } = both.find((r) => r.status === 201).body;
  assert.equal((await loser('POST', `/bookings/${id}/cancel`)).status, 404);
  assert.equal((await winner('POST', `/bookings/${id}/cancel`)).status, 200);
  assert.equal((await loser('POST', '/bookings', slot)).status, 201);
});

test('professional manages own profile only', async () => {
  const faiza = await login('061 777 0000'), asma = await login('asma@gmail.com');
  const { user } = (await faiza('GET', '/auth/me')).body;
  const profile = (await faiza('GET', `/professionals/${user.id}`)).body;
  assert.equal(profile.prices.length, 6);
  assert.equal((await faiza('POST', '/bookings', { priceId: profile.prices[0].id, date: day(4), time: '10:00' })).status, 403);
  assert.equal((await asma('POST', '/me/prices', { categoryId: 1, name: 'X', price: 1 })).status, 403);
  const other = (await faiza('GET', '/booking-options?category=hair')).body[0];
  assert.equal((await faiza('DELETE', `/me/prices/${other.id}`)).status, 404);

  const upload = (bytes) => {
    const f = new FormData();
    f.set('categoryId', profile.categories[0].id); f.set('title', 'New'); f.set('price', '12');
    f.set('image', new Blob([bytes], { type: 'image/png' }), 'a.png');
    return faiza('POST', '/me/designs', f);
  };
  assert.equal((await upload('<script>')).body.field, 'image');
  const added = await upload(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]));
  assert.equal(added.status, 201);
  assert.equal((await faiza('DELETE', `/me/designs/${added.body.id}`)).status, 200);

  await asma('POST', '/bookings', { priceId: profile.prices[0].id, date: day(4), time: '10:00' });
  const [request] = (await faiza('GET', '/me/bookings')).body;
  assert.equal(request.customer, 'Asma');
  assert.equal((await faiza('PUT', `/me/bookings/${request.id}`, { status: 'confirmed' })).status, 200);
  assert.equal((await asma('GET', '/bookings')).body.find((b) => b.id === request.id).status, 'confirmed');
});

test('favorites and admin', async () => {
  const naima = await login('naima@gmail.com'), admin = await login('admin@mogadishubeauty.com');
  await naima('PUT', '/favorites/category/1'); await naima('PUT', '/favorites/category/1');
  assert.deepEqual((await naima('GET', '/favorites')).body.category, [1]);
  assert.equal((await naima('GET', '/admin/customers')).status, 403);
  const [found] = (await admin('GET', '/admin/customers?q=naima')).body;
  assert.equal(found.email, 'naima@gmail.com');
  assert.equal((await admin('GET', '/admin/customers?q=%25')).body.length, 0);
  assert.equal((await admin('PUT', `/admin/customers/${found.id}`, { ...found, email: 'asma@gmail.com' })).body.field, 'email');
  assert.equal((await admin('PUT', `/admin/customers/${found.id}`, { ...found, name: 'Naima A' })).status, 200);
  assert.equal((await admin('DELETE', `/admin/professionals/${found.id}`)).status, 404);
  assert.equal((await admin('DELETE', `/admin/customers/${found.id}`)).status, 200);
  assert.equal((await naima('GET', '/auth/me')).body.user, null);
});

test('password reset works once and signs out old sessions', async (t) => {
  const ifrah = await login('ifrah@gmail.com');
  const log = t.mock.method(console, 'log', () => {});
  await client()('POST', '/auth/forgot-password', { email: 'ifrah@gmail.com' });
  const token = log.mock.calls.flatMap((c) => c.arguments).join(' ').match(/token=(\w+)/)[1];
  const c = client();
  assert.equal((await c('POST', '/auth/reset-password', { token, password: 'a new password' })).status, 200);
  assert.equal((await c('POST', '/auth/reset-password', { token, password: 'a new password' })).status, 400);
  assert.equal((await ifrah('GET', '/auth/me')).body.user, null);
  assert.equal((await c('POST', '/auth/login', { login: 'ifrah@gmail.com', password: 'a new password' })).status, 200);
});
