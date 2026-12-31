import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import multer from 'multer';
import { config } from './config.js';
import { loadUser } from './auth.js';
import { HttpError } from './http.js';
import auth from './routes/auth.js';
import catalog from './routes/catalog.js';
import customer from './routes/customer.js';
import professional from './routes/professional.js';
import admin from './routes/admin.js';

export const app = express();
app.use(helmet());
app.use('/uploads', express.static(config.uploads, { maxAge: '30d', immutable: true }));

const api = express.Router();
api.use(express.json({ limit: '50kb' }), cookieParser(), loadUser);
api.use('/auth', auth);
api.use('/me', professional);
api.use('/admin', admin);
api.use(catalog);
api.use(customer);
api.use(() => { throw new HttpError(404, 'Not found'); });
app.use('/api', api);

// After `npm run build`, the API also serves the website
if (fs.existsSync(config.clientDist)) {
  app.use(express.static(config.clientDist));
  app.use((req, res, next) => (req.method === 'GET' ? res.sendFile(path.join(config.clientDist, 'index.html')) : next()));
}

app.use((err, _req, res, _next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, field: err.field });
  if (err instanceof multer.MulterError)
    return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'The photo must be smaller than 5 MB' : 'Could not read the photo', field: 'image' });
  if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: 'The request could not be read' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});
