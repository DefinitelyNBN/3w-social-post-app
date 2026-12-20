import { HttpError } from './httpError.js';

export const USERNAME_RE = /^[a-zA-Z0-9._]{3,24}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Max decoded image size we accept (after the browser compresses it). */
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
const IMAGE_DATA_URL_RE = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/;

export function validateUsername(username) {
  if (typeof username !== 'string' || !USERNAME_RE.test(username.trim())) {
    throw new HttpError(400, 'Username must be 3-24 characters: letters, numbers, dots or underscores.');
  }
  return username.trim();
}

export function validateEmail(email) {
  if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
    throw new HttpError(400, 'Please enter a valid email address.');
  }
  return email.trim().toLowerCase();
}

export function validatePassword(password) {
  // bcrypt only uses the first 72 bytes, so cap it explicitly.
  if (typeof password !== 'string' || password.length < 6 || password.length > 72) {
    throw new HttpError(400, 'Password must be between 6 and 72 characters.');
  }
  return password;
}

/**
 * Images are sent from the browser as a compressed base64 data URL, so the API
 * stays a single JSON request and no extra file storage bucket is needed.
 */
export function validateImage(image) {
  if (typeof image !== 'string' || !IMAGE_DATA_URL_RE.test(image)) {
    throw new HttpError(400, 'Image must be a base64 data URL (png, jpg, webp or gif).');
  }
  const base64 = image.slice(image.indexOf(',') + 1);
  const bytes = Math.floor((base64.length * 3) / 4);
  if (bytes > MAX_IMAGE_BYTES) {
    throw new HttpError(413, 'Image is larger than 2 MB. Please pick a smaller image.');
  }
  return image;
}
