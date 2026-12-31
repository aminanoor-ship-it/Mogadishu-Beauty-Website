import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import { config } from './config.js';
import { HttpError } from './http.js';

export const readImage = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } }).single('image');

// Decide by the file's own bytes; the name and type sent by the browser cannot be trusted
const extensionOf = (b) => {
  if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
};

export async function saveImage(file) {
  if (!file) throw new HttpError(400, 'Choose a photo', 'image');
  const extension = extensionOf(file.buffer);
  if (!extension) throw new HttpError(400, 'Use a JPG, PNG or WebP photo', 'image');
  const name = `${crypto.randomUUID()}.${extension}`;
  await fs.writeFile(path.join(config.uploads, name), file.buffer);
  return `/uploads/${name}`;
}

// Design images under /images are shared and must stay
export async function removeImage(url) {
  if (url?.startsWith('/uploads/')) await fs.rm(path.join(config.uploads, path.basename(url)), { force: true });
}
