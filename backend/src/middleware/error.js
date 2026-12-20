/** 404 for unknown routes. */
export function notFound(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

/** Single place that turns thrown errors into JSON responses. */
export function errorHandler(error, req, res, next) { // eslint-disable-line no-unused-vars
  // Duplicate key from a unique index (email or username already taken).
  if (error?.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0] || 'value';
    const label = field === 'email' ? 'Email' : field === 'username' ? 'Username' : 'That value';
    return res.status(409).json({ error: `${label} is already registered.` });
  }

  // Mongoose schema validation.
  if (error?.name === 'ValidationError') {
    const first = Object.values(error.errors || {})[0];
    return res.status(400).json({ error: first?.message || 'Invalid data.' });
  }

  // Malformed ObjectId in a URL param.
  if (error?.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid id.' });
  }

  // Body bigger than express.json's limit.
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large. Images must be under 2 MB.' });
  }

  const status = error?.status || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong on the server.' : error.message });
}
