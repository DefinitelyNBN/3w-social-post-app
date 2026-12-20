import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('MONGODB_URI is missing. Copy .env.example to .env and set it.');
  process.exit(1);
}

try {
  await connectDB(MONGODB_URI);
  console.log('MongoDB connected');
  app.listen(PORT, () => console.log(`API listening on port ${PORT}`));
} catch (error) {
  console.error('Failed to start server:', error.message);
  process.exit(1);
}
