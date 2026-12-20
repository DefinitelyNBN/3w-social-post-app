/**
 * End-to-end API smoke test.
 *
 * Runs the real Express app against a throwaway in-memory MongoDB
 * (mongodb-memory-server), so it proves the whole request path — routing,
 * validation, hashing, JWT auth, Mongo queries — without needing Atlas.
 *
 *   npm run smoke
 */
import assert from 'node:assert/strict';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../src/config/db.js';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'smoke-test-secret-value-1234';

const results = [];
function check(name, condition, detail = '') {
  results.push({ name, ok: Boolean(condition), detail });
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
}

const mongod = await MongoMemoryServer.create();
await connectDB(mongod.getUri('threew_social_smoke'));

const { default: app } = await import('../src/app.js');
const server = app.listen(0);
await new Promise((resolve) => server.once('listening', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

async function call(method, path, { body, token } = {}) {
  const response = await fetch(base + path, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  return { status: response.status, body: json };
}

const tinyPng =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==';

try {
  // --- health -----------------------------------------------------------------
  const health = await call('GET', '/api/health');
  check('GET /api/health returns ok', health.status === 200 && health.body.status === 'ok');

  // --- signup -----------------------------------------------------------------
  const signup = await call('POST', '/api/auth/signup', {
    body: { username: 'niyanth', email: 'Niyanth@Example.com', password: 'secret123' },
  });
  check('signup creates a user and returns a token', signup.status === 201 && !!signup.body.token, `status ${signup.status}`);
  check('signup lowercases the email', signup.body?.user?.email === 'niyanth@example.com');
  check('signup never returns the password hash', !JSON.stringify(signup.body).includes('passwordHash'));
  const token = signup.body.token;

  const dupeEmail = await call('POST', '/api/auth/signup', {
    body: { username: 'other', email: 'niyanth@example.com', password: 'secret123' },
  });
  check('duplicate email is rejected with 409', dupeEmail.status === 409, dupeEmail.body?.error);

  const dupeUsername = await call('POST', '/api/auth/signup', {
    body: { username: 'NIYANTH', email: 'fresh@example.com', password: 'secret123' },
  });
  check('duplicate username is rejected case-insensitively', dupeUsername.status === 409, dupeUsername.body?.error);

  const badSignup = await call('POST', '/api/auth/signup', {
    body: { username: 'ab', email: 'not-an-email', password: '123' },
  });
  check('signup validates input', badSignup.status === 400, badSignup.body?.error);

  // --- login ------------------------------------------------------------------
  const badLogin = await call('POST', '/api/auth/login', {
    body: { email: 'niyanth@example.com', password: 'wrongpass' },
  });
  check('wrong password is rejected with 401', badLogin.status === 401);

  const login = await call('POST', '/api/auth/login', {
    body: { email: 'niyanth@example.com', password: 'secret123' },
  });
  check('login returns a token', login.status === 200 && !!login.body.token);

  const me = await call('GET', '/api/auth/me', { token });
  check('GET /api/auth/me resolves the token to the user', me.status === 200 && me.body.user.username === 'niyanth');

  const noToken = await call('GET', '/api/auth/me');
  check('protected route without a token is 401', noToken.status === 401);

  const badToken = await call('GET', '/api/auth/me', { token: 'not.a.jwt' });
  check('protected route with a bad token is 401', badToken.status === 401);

  // --- second user ------------------------------------------------------------
  const second = await call('POST', '/api/auth/signup', {
    body: { username: 'dev.partner', email: 'dev@example.com', password: 'secret123' },
  });
  check('second user can sign up', second.status === 201);
  const token2 = second.body.token;

  // --- create posts -----------------------------------------------------------
  const unauthPost = await call('POST', '/api/posts', { body: { text: 'hello' } });
  check('creating a post requires auth', unauthPost.status === 401);

  const emptyPost = await call('POST', '/api/posts', { body: { text: '   ' }, token });
  check('a post with neither text nor image is rejected', emptyPost.status === 400, emptyPost.body?.error);

  const textPost = await call('POST', '/api/posts', { body: { text: 'First post from the API test.' }, token });
  check('text-only post is created', textPost.status === 201 && textPost.body.post.text.startsWith('First'));
  const textPostId = textPost.body.post.id;

  const imagePost = await call('POST', '/api/posts', { body: { image: tinyPng }, token });
  check('image-only post is created (text optional)', imagePost.status === 201 && imagePost.body.post.image === tinyPng);

  const bothPost = await call('POST', '/api/posts', { body: { text: 'Text and image', image: tinyPng }, token });
  check('post with both text and image is created', bothPost.status === 201);

  const badImage = await call('POST', '/api/posts', { body: { image: 'javascript:alert(1)' }, token });
  check('non-image payload is rejected', badImage.status === 400, badImage.body?.error);

  // --- feed -------------------------------------------------------------------
  const feed = await call('GET', '/api/posts?limit=2');
  check('feed is public (no token needed)', feed.status === 200 && feed.body.posts.length === 2, `count ${feed.body?.posts?.length}`);
  check('feed is newest first', feed.body.posts[0].text === 'Text and image');
  check('feed exposes likes and comments counts', feed.body.posts[0].likesCount === 0 && feed.body.posts[0].commentsCount === 0);
  check('feed returns a next cursor when more posts exist', typeof feed.body.nextCursor === 'string' && feed.body.hasMore === true);

  const feed2 = await call('GET', `/api/posts?limit=2&cursor=${encodeURIComponent(feed.body.nextCursor)}`);
  check('cursor pagination returns the next page', feed2.status === 200 && feed2.body.posts.length === 1, `count ${feed2.body?.posts?.length}`);
  check('pages do not overlap', feed2.body.posts[0].id !== feed.body.posts[0].id);
  check('last page reports hasMore=false', feed2.body.hasMore === false && feed2.body.nextCursor === null);

  const badCursor = await call('GET', '/api/posts?cursor=nonsense');
  check('invalid cursor is rejected', badCursor.status === 400);

  // --- likes ------------------------------------------------------------------
  const like1 = await call('POST', `/api/posts/${textPostId}/like`, { token: token2 });
  check('like toggles on', like1.status === 200 && like1.body.liked === true && like1.body.likesCount === 1);
  check('like stores the username', like1.body.likedBy.includes('dev.partner'));

  const like2 = await call('POST', `/api/posts/${textPostId}/like`, { token: token2 });
  check('like toggles off', like2.body.liked === false && like2.body.likesCount === 0);

  await call('POST', `/api/posts/${textPostId}/like`, { token: token2 });
  const likeMine = await call('POST', `/api/posts/${textPostId}/like`, { token });
  check('two different users can both like', likeMine.body.likesCount === 2, `count ${likeMine.body.likesCount}`);

  const feedAsLiker = await call('GET', '/api/posts?limit=30', { token });
  const likedPost = feedAsLiker.body.posts.find((post) => post.id === textPostId);
  check('likedByMe is true for the viewer who liked', likedPost.likedByMe === true);
  const otherView = feedAsLiker.body.posts.find((post) => post.id === imagePostIdOr(feedAsLiker.body.posts));
  check('likedByMe is false for a post the viewer did not like', otherView ? otherView.likedByMe === false : true);

  const anonymousFeed = await call('GET', '/api/posts?limit=30');
  check('anonymous feed shows likedBy usernames', anonymousFeed.body.posts.find((p) => p.id === textPostId).likedBy.length === 2);

  // --- comments ---------------------------------------------------------------
  const comment = await call('POST', `/api/posts/${textPostId}/comments`, { body: { text: 'Nice one!' }, token: token2 });
  check('comment is created', comment.status === 201 && comment.body.comment.username === 'dev.partner');
  check('comment count comes back with the comment', comment.body.commentsCount === 1);

  const emptyComment = await call('POST', `/api/posts/${textPostId}/comments`, { body: { text: '' }, token });
  check('empty comment is rejected', emptyComment.status === 400);

  const feedAfterComment = await call('GET', '/api/posts?limit=30', { token });
  const commented = feedAfterComment.body.posts.find((post) => post.id === textPostId);
  check('feed shows the comment with its username', commented.commentsCount === 1 && commented.comments[0].username === 'dev.partner');

  const missingPost = await call('POST', '/api/posts/64b7f3f1f1f1f1f1f1f1f1f1/like', { token });
  check('liking a missing post is 404', missingPost.status === 404);

  // --- two collections --------------------------------------------------------
  const collections = (await mongoose.connection.db.listCollections().toArray()).map((c) => c.name).sort();
  check('database holds exactly two collections', collections.length === 2 && collections.join(',') === 'posts,users', collections.join(','));

  // --- unknown route ----------------------------------------------------------
  const missing = await call('GET', '/api/nope');
  check('unknown route returns 404 JSON', missing.status === 404 && !!missing.body.error);
} catch (error) {
  console.error('Test run crashed:', error);
  results.push({ name: 'unexpected crash', ok: false, detail: error.message });
} finally {
  server.close();
  await disconnectDB();
  await mongod.stop();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length) {
  console.log('Failed:', failed.map((f) => f.name).join(' | '));
  process.exit(1);
}

function imagePostIdOr(posts) {
  const post = posts.find((p) => p.image && !p.text);
  return post?.id;
}
