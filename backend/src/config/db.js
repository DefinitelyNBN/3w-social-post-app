import mongoose from 'mongoose';

/**
 * Connect to MongoDB (local or Atlas).
 * Mongoose keeps one pooled connection for the whole process.
 */
export async function connectDB(uri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
    // Keep the pool small on free Atlas tiers.
    maxPoolSize: 10,
  });
  return mongoose.connection;
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
