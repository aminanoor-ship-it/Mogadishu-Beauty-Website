import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { one } from './db.js';
import { HttpError } from './http.js';

const COOKIE = 'mb_session';
const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: config.production, path: '/' };
const week = 7 * 24 * 60 * 60;

export const publicUser = (u) => ({ id: u.id, role: u.role, name: u.full_name, email: u.email, phone: u.phone });

export function startSession(res, user) {
  const token = jwt.sign({ sub: String(user.id), v: user.token_version }, config.jwtSecret, { expiresIn: week });
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: week * 1000 });
}

export const endSession = (res) => res.clearCookie(COOKIE, cookieOptions);

// Loads the user on every request, so deleted accounts and changed passwords take effect at once
export async function loadUser(req, _res, next) {
  const token = req.cookies[COOKIE];
  if (token) {
    let claims;
    try { claims = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] }); } catch { /* expired or invalid */ }
    const user = claims && await one('SELECT * FROM users WHERE id = ?', [claims.sub]);
    if (user && user.token_version === claims.v) req.user = user;
  }
  next();
}

export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user) throw new HttpError(401, 'Please log in first');
  if (roles.length && !roles.includes(req.user.role)) throw new HttpError(403, 'You do not have access to this');
  next();
};
