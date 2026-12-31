import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env'), quiet: true });
const env = process.env;
const dbSsl = env.DB_SSL_CA_FILE
  ? { ca: fs.readFileSync(path.resolve(root, env.DB_SSL_CA_FILE), 'utf8') }
  : env.DB_SSL === 'true'
    ? {}
    : undefined;

if (!env.JWT_SECRET) throw new Error('JWT_SECRET is missing. Run "npm run db:setup" to create server/.env.');

export const config = {
  port: Number(env.PORT) || 4000,
  production: env.NODE_ENV === 'production',
  jwtSecret: env.JWT_SECRET,
  appUrl: env.APP_URL || 'http://localhost:5173',
  smtpUrl: env.SMTP_URL || '',
  mailFrom: env.MAIL_FROM || 'Mogadishu Beauty <info@mogadishubeauty.com>',
  seedPassword: env.SEED_PASSWORD || 'MogadishuBeauty2026',
  uploads: path.join(root, 'uploads'),
  clientDist: path.resolve(root, '../client/dist'),
  db: {
    host: env.DB_HOST || '127.0.0.1',
    port: Number(env.DB_PORT) || 3306,
    user: env.DB_USER || 'root',
    password: env.DB_PASSWORD || '',
    database: env.DB_NAME || 'mogadishu_beauty',
    ssl: dbSsl,
  },
};
