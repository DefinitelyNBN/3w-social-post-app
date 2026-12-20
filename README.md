# Mini Social Post App (3W Round 1 Task)

A simple social feed built for the 3W Business Private Limited Full Stack internship Round 1 task. Users can create an account, post text or images, view the public feed, and like or comment with instant updates.

- **Frontend:** React 18 + Vite, plain CSS (no TailwindCSS)
- **Backend:** Node.js + Express, JWT auth, bcrypt password hashing
- **Database:** MongoDB Atlas (Mongoose), strictly two collections (`users` and `posts`)

## Live Links

- **Frontend (Vercel):** https://3w-social-post-app-ecru.vercel.app
- **Backend API (Render):** https://threew-social-post-app-jm4k.onrender.com
- **Health Check:** https://threew-social-post-app-jm4k.onrender.com/api/health
- **GitHub Repository:** https://github.com/DefinitelyNBN/3w-social-post-app

Note: Render's free tier sleeps after inactivity, so the first request may take around 30 to 60 seconds to wake up.

## Screenshots

### Desktop (Dark Mode)

![Feed on desktop in dark mode](docs/screenshots/feed-desktop.png)

### Desktop (Light Mode)

![Feed on desktop in light mode](docs/screenshots/feed-light.png)

### Mobile & Login

| Mobile Feed | Login Page |
| --- | --- |
| <img src="docs/screenshots/feed-mobile.png" width="280" alt="Feed on mobile" /> | <img src="docs/screenshots/login.png" width="460" alt="Login page" /> |

## Features

- Email/password signup and login with bcrypt password hashing and JWT authentication.
- Create posts with text, an image, or both (images are compressed client-side before upload).
- Public feed readable logged out or logged in, showing username, content, image lightbox viewer, total likes/comments counts, and saved usernames.
- Instant optimistic updates for likes and comments with rollback if a request fails, backed by atomic `$pull`/`$push` updates.
- Cursor-based pagination on `(createdAt, _id)` with infinite scroll and a Load more fallback.
- UI inspired by the TaskPlanet Social page with dark/light mode toggle, search, post filter pills (`All Posts`, `With Images`, `Most Liked`, `Most Commented`, `My Posts`), daily rewards summary, leaderboard popup, and a responsive bottom nav bar on phones.

## Project Structure

```text
.
├── backend/                Express REST API
│   ├── src/
│   │   ├── config/         db.js, env.js
│   │   ├── models/         User.js, Post.js (only two collections)
│   │   ├── controllers/    auth.controller.js, post.controller.js
│   │   ├── routes/         auth.routes.js, post.routes.js
│   │   ├── middleware/     auth.js (JWT), error.js
│   │   └── utils/          validation.js, cursor.js, httpError.js
│   └── tests/              smoke.test.js, local-db.mjs
├── frontend/               React SPA
│   └── src/
│       ├── pages/          Feed.jsx, Login.jsx, Signup.jsx
│       ├── components/     NavBar, RewardsCard, Composer, PostCard, LeaderboardModal, Avatar, Toast, Icons
│       ├── context/        AuthContext.jsx, ThemeContext.jsx
│       ├── lib/            api.js, image.js, format.js, rewards.js
│       └── styles.css      Plain CSS (dark and light themes)
├── docs/screenshots/       Screenshots of the deployed build
└── WALKTHROUGH.md          Detailed local setup guide
```

## Run Locally

See [WALKTHROUGH.md](WALKTHROUGH.md) for full step-by-step instructions. Quick version (Node 18+ required):

```bash
# Terminal 1: MongoDB (optional if using MongoDB Atlas)
cd backend
npm run dev:db

# Terminal 2: Backend API
cd backend
cp .env.example .env      # set MONGODB_URI and JWT_SECRET
npm install
npm start

# Terminal 3: Frontend
cd frontend
npm install
npm run dev               # http://localhost:5173
```

### API Smoke Tests

Runs 41 checks against an in-memory MongoDB, including confirming the database holds only two collections (`posts` and `users`):

```bash
cd backend
npm run smoke
```

## API Endpoints

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/signup` | None | Create account, returns JWT |
| POST | `/api/auth/login` | None | Log in, returns JWT |
| GET | `/api/auth/me` | Bearer | Current user |
| GET | `/api/posts?limit=10&cursor=...` | Optional | Public feed, newest first, cursor paginated |
| POST | `/api/posts` | Bearer | Create post `{ text?, image? }` (at least one) |
| POST | `/api/posts/:id/like` | Bearer | Toggle like, returns count and usernames |
| POST | `/api/posts/:id/comments` | Bearer | Add comment `{ text }` |
| GET | `/api/health` | None | Health check |

## Design Notes

- Likes and comments are embedded inside each `posts` document along with the user's `username`, keeping the database to exactly two collections (`users` and `posts`) and avoiding extra lookups.
- The daily rewards card, leaderboard, search bar, and filter pills all operate on the loaded feed data on the client, so no extra collections are needed.
- Images are resized and compressed in the browser (canvas, max 1200px JPEG) and stored as base64 data URLs (2 MB server limit) so they persist across Render redeploys without an external storage bucket.
- Pagination uses `(createdAt, _id)` cursors with a compound index instead of `skip`/`limit`.
- Passwords are hashed with bcrypt and excluded from API responses (`select: false`). Errors always return JSON `{ "error": "..." }`.
