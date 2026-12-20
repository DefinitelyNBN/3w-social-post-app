import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { getJwtSecret, jwtExpiresIn } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';
import { validateEmail, validatePassword, validateUsername } from '../utils/validation.js';

const BCRYPT_ROUNDS = 10;

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), username: user.username }, getJwtSecret(), {
    expiresIn: jwtExpiresIn,
  });
}

/** POST /api/auth/signup */
export async function signup(req, res, next) {
  try {
    const username = validateUsername(req.body?.username);
    const email = validateEmail(req.body?.email);
    const password = validatePassword(req.body?.password);

    // Case-insensitive username check: "Niyanth" and "niyanth" should not both exist.
    const existing = await User.findOne({
      $or: [{ email }, { username: new RegExp(`^${escapeRegex(username)}$`, 'i') }],
    });
    if (existing) {
      throw new HttpError(
        409,
        existing.email === email ? 'Email is already registered.' : 'Username is already taken.'
      );
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await User.create({ username, email, passwordHash });

    res.status(201).json({ token: signToken(user), user: user.toPublicJSON() });
  } catch (error) {
    next(error);
  }
}

/** POST /api/auth/login */
export async function login(req, res, next) {
  try {
    const email = validateEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const user = await User.findOne({ email }).select('+passwordHash');
    // Same message for unknown email and wrong password so the API does not
    // reveal which emails have accounts.
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new HttpError(401, 'Incorrect email or password.');
    }

    res.json({ token: signToken(user), user: user.toPublicJSON() });
  } catch (error) {
    next(error);
  }
}

/** GET /api/auth/me (requires auth) */
export async function me(req, res) {
  res.json({ user: req.user.toPublicJSON() });
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
