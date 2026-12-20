/**
 * Optional dev helper: starts a throwaway in-memory MongoDB on port 27017 so the
 * app can be run without installing MongoDB locally.
 *
 *   npm run dev:db     (terminal 1)
 *   npm start          (terminal 2, with MONGODB_URI=mongodb://127.0.0.1:27017/threew_social)
 *
 * For anything real (and for the deployed app) use MongoDB Atlas.
 */
import { MongoMemoryServer } from 'mongodb-memory-server';

const mongod = await MongoMemoryServer.create({
  instance: { port: 27017, dbName: 'threew_social' },
});

console.log(`In-memory MongoDB ready: ${mongod.getUri('threew_social')}`);
console.log('Data is discarded when this process stops.');

async function shutdown() {
  await mongod.stop();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
setInterval(() => {}, 1 << 30);
