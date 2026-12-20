# Manual Startup Walkthrough — Mini Social Post App (3W)

This guide walks you through starting, verifying, and stopping the app manually from scratch on your machine.

## How the App Fits Together

You run three processes locally:

| Component | Folder / Tool | Default Port | This Mac's Setup | Purpose |
| --- | --- | --- | --- | --- |
| **Database** | MongoDB (`mongod` or `dev:db`) | `27017` | `27017` | Stores `users` and `posts` collections |
| **Backend API** | `backend/` (Express) | `5000` | `5001`\* | REST API (`/api/...`) + JWT auth |
| **Frontend UI** | `frontend/` (React + Vite) | `5173` | `5173` | Web app you open in your browser |

> **\*Why port `5001` on macOS?**  
> macOS AirPlay Receiver listens on port `5000` by default, which causes conflicts or unexpected `403` responses on `/api` requests. This machine's `.env` files are already configured to use port `5001` to avoid that conflict. On Linux/Windows (or if you disable AirPlay Receiver), port `5000` works fine.

---

## Prerequisites

- **Node.js 18+** and **npm** (check with `node -v && npm -v`)
- **MongoDB** — pick any one option:
  1. Local MongoDB installed via Homebrew (`/opt/homebrew/bin/mongod`) — keeps your data between restarts.
  2. Built-in throwaway in-memory MongoDB (`npm run dev:db` in `backend/`) — zero setup, data resets when stopped.
  3. A free MongoDB Atlas cluster connection string.

---

## One-Time Setup

If you are cloning fresh (or setting up on a new machine), run these steps once. *(Already done in this workspace.)*

### 1. Install Dependencies

Open a terminal in the project root (`3w-social-app/`):

```bash
cd backend && npm install
cd ../frontend && npm install
cd ..
```

### 2. Create `backend/.env`

Copy the example file:

```bash
cp backend/.env.example backend/.env
```

Generate a random `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Edit `backend/.env` so it looks like this (paste the generated value for `JWT_SECRET`):

```env
MONGODB_URI=mongodb://127.0.0.1:27017/threew_social
JWT_SECRET=<paste-generated-random-string>
JWT_EXPIRES_IN=7d
PORT=5001
CORS_ORIGIN=*
```

> Use `PORT=5000` if port `5000` is free on your machine. If you use MongoDB Atlas, replace `MONGODB_URI` with your `mongodb+srv://...` connection string.

### 3. Configure `frontend/.env`

Choose **one** of these two ways for the frontend to reach the backend:

- **Option A — Direct URL (currently configured on this Mac for port `5001`):**
  Create `frontend/.env`:
  ```env
  VITE_API_URL=http://localhost:5001
  ```
  Then you can run plain `npm run dev` in `frontend/` and it will talk directly to `http://localhost:5001` (CORS is already enabled with `CORS_ORIGIN=*` in `backend/.env`).

- **Option B — Vite dev proxy (recommended if backend runs on port `5000`):**
  Leave `VITE_API_URL=` empty (or omit `frontend/.env`). Vite proxies `/api` to `http://localhost:5000` automatically.  
  If your backend is on `5001` and you still want to use the proxy, pass `VITE_PROXY_TARGET` in the shell when starting Vite (see Terminal 3 below).

---

## Starting the App Manually (3 Terminals)

Open **three separate terminal tabs/windows** at the project root (`3w-social-app/`). Start them in order: Database → Backend → Frontend.

### Terminal 1 — Start MongoDB

Pick **one** of the options below (skip this terminal completely if using MongoDB Atlas):

- **Option A: Local MongoDB (persistent data — macOS Homebrew)**
  ```bash
  /opt/homebrew/bin/mongod --dbpath /opt/homebrew/var/mongodb --bind_ip 127.0.0.1 --port 27017
  ```
  Leave this terminal open. When you see `Waiting for connections` in the logs, MongoDB is ready.

- **Option B: Built-in In-Memory MongoDB (temporary data, zero install)**
  ```bash
  cd backend
  npm run dev:db
  ```
  Expected output:
  ```text
  In-memory MongoDB ready: mongodb://127.0.0.1:27017/threew_social
  Data is discarded when this process stops.
  ```

### Terminal 2 — Start the Backend API

```bash
cd backend
npm start
```

*(For auto-reload whenever you edit backend files, use `npm run dev` instead of `npm start`.)*

Expected output:

```text
MongoDB connected
API listening on port 5001
```

Quick check — open <http://localhost:5001/api/health> in your browser (or run `curl http://localhost:5001/api/health`). You should see:

```json
{"status":"ok","uptimeSeconds":5}
```

### Terminal 3 — Start the Frontend UI

```bash
cd frontend
npm run dev
```

*(If you did **not** set `VITE_API_URL` in `frontend/.env` and your backend is on port `5001`, run `VITE_PROXY_TARGET=http://localhost:5001 npm run dev` instead.)*

Expected output:

```text
VITE v5.4.21  ready in ... ms

➜  Local:   http://localhost:5173/
```

Open **<http://localhost:5173>** in your browser.

---

## Verifying Everything Works

### Run the Automated API Smoke Tests

You can run this anytime (even if MongoDB is stopped — it spins up its own temporary in-memory database):

```bash
cd backend
npm run smoke
```

You should see `41/41 checks passed`, covering signup, login, JWT validation, text/image posts, cursor pagination, likes, comments, and confirming that the database contains exactly two collections (`posts`, `users`).

### Manual Browser Checklist

1. Open <http://localhost:5173> — the public feed loads (empty at first on a fresh database).
2. Click **Sign up**, create an account (username 3–24 chars: letters, numbers, dots, or underscores).
3. Create three posts:
   - Text only
   - Image only (images are compressed client-side; max 2 MB accepted by the API)
   - Text + image
4. Click **Like** on a post and add a **Comment**.
5. Refresh the page — your login session, posts, likes, and comments should persist.
6. Log out, then confirm you can still view the public feed as a guest (tapping Like prompts login).
7. Resize the browser window to phone width to check the responsive mobile bottom navigation.

---

## Stopping the App

In each of the three terminals, press **`Ctrl + C`**.

- If you used local `mongod` (Option A), your users and posts are saved in `/opt/homebrew/var/mongodb` and will still be there next time you start up.
- If you used `npm run dev:db` (Option B), all data is cleared when it stops.

---

## Environment Variables Reference

### `backend/.env`

| Variable | Example | Description |
| --- | --- | --- |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/threew_social` | Required. Local or Atlas MongoDB connection string. |
| `JWT_SECRET` | 64-char hex string | Required in production (16+ chars). Signs auth tokens. |
| `JWT_EXPIRES_IN` | `7d` | Optional token expiry duration. Defaults to `7d`. |
| `PORT` | `5001` (or `5000`) | Optional server port. Defaults to `5000`. |
| `CORS_ORIGIN` | `*` | Comma-separated allowed frontend origins (e.g. your Vercel URL in production). |

### `frontend/.env`

| Variable | Example | Description |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:5001` | Backend base URL (with or without trailing `/api`). Leave empty to use Vite's `/api` proxy. |

*(Note: `VITE_PROXY_TARGET` is only read from the shell environment by `frontend/vite.config.js`, not from `frontend/.env`.)*

---

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `MONGODB_URI is missing` | `backend/.env` does not exist or lacks `MONGODB_URI`. | Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI`. |
| `Failed to start server: connect ECONNREFUSED 127.0.0.1:27017` | MongoDB is not running yet. | Start Terminal 1 (`mongod` or `npm run dev:db`) before Terminal 2. |
| `EADDRINUSE` or `403` on `/api/*` with port `5000` | macOS AirPlay Receiver occupies port `5000`. | Use `PORT=5001` in `backend/.env` (and `VITE_API_URL=http://localhost:5001` in `frontend/.env`), **or** turn off AirPlay Receiver in *System Settings → General → AirDrop & Handoff*. |
| `Cannot reach the server.` in the UI | Backend isn't running, or `VITE_API_URL` points to the wrong port. | Confirm Terminal 2 says `API listening on port 5001` and `frontend/.env` matches that port. Restart Vite after editing `frontend/.env`. |
| Proxy still hits `localhost:5000` even with `VITE_PROXY_TARGET` in `.env` | Vite config reads `process.env.VITE_PROXY_TARGET` before loading `.env` files. | Run `VITE_PROXY_TARGET=http://localhost:5001 npm run dev` directly, or set `VITE_API_URL=http://localhost:5001` in `frontend/.env`. |
| Want to wipe all local test data | Local `mongod` persists data on disk. | Stop `mongod` and delete the files inside `/opt/homebrew/var/mongodb` (or use `npm run dev:db` for throwaway sessions). |

---

## Deploying to Production

When you're ready to deploy (MongoDB Atlas + Render + Vercel/Netlify), see the deployment sections in [README.md](./README.md). Remember not to commit `.env` files (already ignored by `.gitignore`).
