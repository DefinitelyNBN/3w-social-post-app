# Mini Social Post App — 3W Round 1 Task

A small social feed: create an account, post text or an image, and like and comment on
everyone's posts. Built for the 3W Business Private Limited Full Stack internship Round 1
task.

- **Frontend:** React 18 + Vite, plain CSS (no Tailwind)
- **Backend:** Node.js + Express, JWT auth, bcrypt password hashing
- **Database:** MongoDB (Mongoose), **exactly two collections** — `users` and `posts`

![Feed on desktop](docs/screenshots/feed-desktop.png)

## What is inside

```
.
├── backend/            Express REST API
│   ├── src/
│   │   ├── models/     User.js, Post.js            (the only two collections)
│   │   ├── controllers/auth.controller.js, post.controller.js
│   │   ├── routes/     auth.routes.js, post.routes.js
│   │   ├── middleware/ auth.js (JWT), error.js (JSON errors)
│   │   └── utils/      validation.js, cursor.js, httpError.js
│   └── tests/          smoke.test.js (API test), local-db.mjs (dev helper)
├── frontend/           React SPA
│   └── src/
│       ├── pages/      Feed.jsx, Login.jsx, Signup.jsx
│       ├── components/ NavBar, Composer, PostCard, Avatar, Toast, Icons
│       ├── context/    AuthContext.jsx (login state)
│       ├── lib/        api.js, image.js (client-side compression), format.js
│       └── styles.css  all styling, hand written
└── docs/screenshots/
```

## Run it locally

You need Node 18+ and a MongoDB database (local install or a free Atlas cluster).

**1. Backend**

```bash
cd backend
cp .env.example .env          # then set MONGODB_URI and JWT_SECRET
npm install
npm start                     # http://localhost:5000
```

If you do not have MongoDB installed, run `npm run dev:db` in a second terminal first. It
starts a throwaway in-memory MongoDB on port 27017 and prints the URI to use.

**2. Frontend**

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173
```

Vite proxies `/api` to `http://localhost:5000`, so there is no CORS setup to do locally.
Open http://localhost:5173, sign up, and post something.

**3. Run the API tests (optional)**

```bash
cd backend
npm run smoke
```

41 checks run the real Express app against an in-memory MongoDB: signup/login/validation,
JWT rejection, text-only and image-only posts, the public feed, cursor pagination, likes
(toggle, two users, usernames), comments, and a final assertion that the database really
holds only two collections.

## API

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/signup` | – | Create account, returns JWT |
| POST | `/api/auth/login` | – | Log in, returns JWT |
| GET | `/api/auth/me` | Bearer | Current user |
| GET | `/api/posts?limit=8&cursor=…` | optional | Public feed, newest first, cursor paginated |
| POST | `/api/posts` | Bearer | Create post `{ text?, image? }` (at least one) |
| POST | `/api/posts/:id/like` | Bearer | Toggle like, returns count + usernames |
| POST | `/api/posts/:id/comments` | Bearer | Add comment `{ text }` |
| GET | `/api/health` | – | Health check for Render |

## How the two-collection rule shapes the design

The brief allows only two collections, so likes and comments are **embedded in the post
document** rather than living in their own collections. Each like and comment stores the
`username` next to the user id, which is what the feed displays ("Liked by @meera and
@rahul.dev", comment author names) without extra queries. Liking is a single atomic
`$pull`/`$push` update, so two taps from two devices cannot create a duplicate like.

Images are compressed in the browser (canvas, max 1200px, JPEG 0.82, usually 100–350 KB)
and stored as a base64 data URL on the post. That keeps the project inside the two
collections and needs no file storage bucket — important because Render's free tier has an
ephemeral disk, so files written to the server would disappear on every deploy. The API
rejects anything over 2 MB.

Pagination is keyset/cursor based on `(createdAt, _id)` rather than `skip`/`limit`, so page
20 costs the same as page 1. The feed loads the next page automatically when you scroll
near the bottom, with a "Load more posts" button as a fallback.

## Interpretations worth knowing

1. **"Public feed"** — anyone, logged in or not, can read the feed. Posting, liking and
   commenting require an account. Guests tapping Like are sent to the login page.
2. **"Both fields should not be mandatory (either one is enough)"** — a post needs text, an
   image, or both; an empty post is rejected.
3. **TaskPlanet UI inspiration** — the Android app could not be installed here, so the UI
   follows a standard mobile social feed: card feed, gradient avatars, like/comment bar,
   bottom navigation on phones, sticky top bar on desktop.
4. **React Native was optional** — the web version (React.js) was chosen.
5. **No email verification, password reset or profile pictures** — none were requested, so
   they were left out rather than half-built.

## Publish the repository on GitHub

The `.gitignore` already excludes `node_modules/`, `dist/` and every `.env` file.

```bash
cd 3w-social-app
git init
git add .
git commit -m "Mini social post app: React + Express + MongoDB"
git branch -M main
```

Then on GitHub: **New repository** → name it `3w-social-post-app` → **Public** → do **not**
add a README, .gitignore or licence (the folder already has them) → **Create repository**.

```bash
git remote add origin https://github.com/<your-username>/3w-social-post-app.git
git push -u origin main
```

Open the repo in a browser and confirm: it is public, and `backend/` and `frontend/` are
both visible at the top level. Check that no `.env` file is in the list.

## Deploy the database — MongoDB Atlas

1. Sign in at <https://cloud.mongodb.com> → **Create** a free **M0** cluster.
2. **Database Access** → **Add New Database User** → username + password (save them).
3. **Network Access** → **Add IP Address** → `0.0.0.0/0` (Render's free tier has no fixed
   outbound IPs, so this is required).
4. **Connect** → **Drivers** → copy the `mongodb+srv://…` string and put the database name
   in it: `mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/threew_social`.
5. If your password contains `@ : / ?`, URL-encode it or pick a simpler password.

## Deploy the backend — Render

1. <https://render.com> → **New** → **Web Service** → connect the GitHub repo.
2. Settings:
   - **Root Directory:** `backend`
   - **Runtime:** Node
   - **Build Command:** `npm install --omit=dev`
   - **Start Command:** `npm start`
   - **Instance type:** Free
3. **Environment variables:**

   | Key | Value |
   | --- | --- |
   | `MONGODB_URI` | the Atlas connection string from above |
   | `JWT_SECRET` | any long random string (32+ characters) |
   | `NODE_ENV` | `production` |
   | `CORS_ORIGIN` | your frontend URL, e.g. `https://3w-social.vercel.app` |
   | `JWT_EXPIRES_IN` | `7d` |

4. **Create Web Service**. When it finishes, open `https://<service-name>.onrender.com/api/health`.
   You should see `{"status":"ok","uptimeSeconds":…}`.
5. The free tier sleeps after ~15 minutes of inactivity; the first request afterwards takes
   30–60 seconds to wake up. That is normal, not a bug.

## Deploy the frontend — Vercel

1. <https://vercel.com> → **Add New…** → **Project** → import the same repo.
2. Settings:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. **Environment variable:** `VITE_API_URL` = `https://<service-name>.onrender.com`
   (no `/api` needed — a value ending in `/api` is also accepted)
4. **Deploy**, then open the URL.
5. If the site loads but actions fail with a network/CORS error, go back to Render and set
   `CORS_ORIGIN` to the exact Vercel URL (no trailing slash), then redeploy the backend.

**Netlify instead of Vercel:** Base directory `frontend`, build command `npm run build`,
publish directory `frontend/dist`. `frontend/public/_redirects` is already included so deep
links work.

## Final check before you submit (5 minutes)

- [ ] Open the deployed frontend and **sign up** with an email you have not used before.
- [ ] Post text only. Post an image only. Post text + image.
- [ ] Like a post, comment on it, then **refresh** — the like and comment are still there.
- [ ] Log out and log back in.
- [ ] Resize the window to phone width — the bottom navigation appears and nothing overflows.
- [ ] The GitHub repo is public and both folders are visible.
- [ ] The backend `/api/health` URL opens.

## Submitting

- **Deadline: 21 December 2026.**
- Fill the **Round 1 Task Submission Form**. In the copy of the task document, the form line
  reads "(TASK FORM LINK)" — a placeholder, not a real link — so open the document itself and
  use the form link there (the email says the form is attached to the document). If the link
  still does not open, email hr@triplewsols.com.
- Have these three ready to paste: GitHub repo URL, frontend URL, backend URL.
- Do **not** reply to the HR email with the task — the email says not to.

## Notes for the reviewer

- Passwords are hashed with bcrypt (10 rounds) and never returned by the API.
- The JWT is stored in `localStorage` and sent as a Bearer token; a 401 drops the session.
- Error responses are always JSON: `{ "error": "message" }`.
- Every request is validated server side (username/email format, password length, post
  length, comment length, image type and size, cursor format, ObjectId format).
- The UI updates likes and comments optimistically and rolls back if the request fails.
