import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes.js';
import postRoutes from './routes/post.routes.js';
import { errorHandler, notFound } from './middleware/error.js';

const app = express();

// Render (and most hosts) terminate TLS at a proxy in front of the app.
app.set('trust proxy', 1);

/**
 * CORS: the frontend is deployed on a different origin (Vercel/Netlify) than
 * the API (Render), so allow the origins listed in CORS_ORIGIN.
 */
const configured = (process.env.CORS_ORIGIN || '*')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: configured.includes('*') ? true : configured,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Images travel inside the JSON body as compressed data URLs, so raise the limit
// above express's 100kb default. 5mb comfortably fits a 2MB image once base64
// encoded.
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptimeSeconds: Math.round(process.uptime()) });
});

app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
