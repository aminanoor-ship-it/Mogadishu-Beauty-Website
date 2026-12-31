import fs from 'node:fs';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import mysql from 'mysql2/promise';
import { seed } from './seed.js';

const envFile = new URL('../.env', import.meta.url);

export async function setupDatabase({ reset = false } = {}) {
  const { config } = await import('../src/config.js');
  if (!/^\w+$/.test(config.db.database)) throw new Error('DB_NAME may only contain letters, numbers and _');
  const { database, ...server } = config.db;
  const db = await mysql.createConnection({ ...server, multipleStatements: true });
  try {
    if (reset) await db.query(`DROP DATABASE IF EXISTS \`${database}\``);
    await db.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await db.query(`USE \`${database}\``);
    await db.query(fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
    const [[{ n }]] = await db.query('SELECT COUNT(*) AS n FROM users');
    if (n > 0) return 'already has data, nothing changed';
    await db.beginTransaction();
    await seed(db, config.seedPassword);
    await db.commit();
    return 'created and filled with the design content';
  } finally {
    await db.end();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!fs.existsSync(envFile)) {
    const example = fs.readFileSync(new URL('../.env.example', import.meta.url), 'utf8');
    fs.writeFileSync(envFile, example.replace(/^JWT_SECRET=$/m, `JWT_SECRET=${crypto.randomBytes(48).toString('hex')}`));
    console.log('Created server/.env. Check DB_USER and DB_PASSWORD in it.');
  }
  try {
    console.log('Database', await setupDatabase({ reset: process.argv.includes('--reset') }));
  } catch (err) {
    console.error(err.code === 'ER_ACCESS_DENIED_ERROR'
      ? 'MySQL refused the login. Put your MySQL password in DB_PASSWORD in server/.env and run this again.'
      : err);
    process.exitCode = 1;
  }
}
