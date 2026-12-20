import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { getJwtSecret } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

function readToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

/** Loads the user behind a valid token, or rejects with 401. */
export async function requireAuth(req, res, next) {
  try {
    const token = readToken(req);
    if (!token) throw new HttpError(401, 'Please log in to continue.');

    let payload;
    try {
      payload = jwt.verify(token, getJwtSecret());
    } catch {
      throw new HttpError(401, 'Your session has expired. Please log in again.');
    }

    const user = await User.findById(payload.sub);
    if (!user) throw new HttpError(401, 'Account no longer exists.');

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Attaches req.user when a valid token is present but never blocks the request.
 * The public feed uses this so logged-out visitors can still read posts.
 */
export async function optionalAuth(req, res, next) {
  try {
    const token = readToken(req);
    if (!token) return next();
    const payload = jwt.verify(token, getJwtSecret());
    const user = await User.findById(payload.sub);
    if (user) req.user = user;
    next();
  } catch {
    // Bad or expired token on a public route: just treat the visitor as anonymous.
    next();
  }
}
