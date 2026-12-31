import { z } from 'zod';

export class HttpError extends Error {
  constructor(status, message, field) {
    super(message);
    this.status = status;
    this.field = field;
  }
}

export const parse = (schema, data) => {
  const result = schema.safeParse(data ?? {});
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  throw new HttpError(400, issue.message, issue.path[0]);
};

export const idParam = (req) => parse(z.object({ id: z.coerce.number('Not found').int().positive() }), req.params).id;

const text = (label, max) => z.string(`${label} is required`).trim().min(1, `${label} is required`).max(max, `${label} is too long`);

export const fields = {
  text,
  name: text('Full name', 100),
  email: z.string('Email is required').trim().toLowerCase().max(190).pipe(z.email('Enter a valid email address')),
  phone: z.string('Phone number is required').transform((v) => v.replace(/\D/g, '').replace(/^252/, '0'))
    .pipe(z.string().regex(/^0\d{8,9}$/, 'Enter a valid phone number, like 061 000 0000')),
  // bcrypt only reads the first 72 bytes
  password: z.string('Password is required').min(8, 'Password must be at least 8 characters')
    .refine((v) => Buffer.byteLength(v) <= 72, 'Password is too long'),
  price: z.coerce.number('Enter a price').positive('Price must be more than 0').max(10000, 'Price is too high'),
  id: z.coerce.number('Choose an option').int().positive('Choose an option'),
};

// Turns a duplicate email or phone into a message the form can show
export const friendlyDuplicate = (err) => {
  if (err.code !== 'ER_DUP_ENTRY') return err;
  const phone = /phone/.test(err.sqlMessage);
  return new HttpError(409, `An account with this ${phone ? 'phone number' : 'email'} already exists`, phone ? 'phone' : 'email');
};
