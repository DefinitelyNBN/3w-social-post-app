# Requirement checklist — 3W Round 1 task

Every line below is taken from the task document
(`3W – Full Stack Internship Assignment`, "Task 1: Build a Mini Social Post Application").
Status is what is true in this folder **right now**.

## Step 1 — Explore the reference app

| Requirement | Where it is satisfied | Status |
| --- | --- | --- |
| Look at the TaskPlanet Social Page and take UI inspiration | `frontend/src/styles.css`, `frontend/src/components/PostCard.jsx`, mobile bottom nav in `NavBar.jsx` | **Interpreted, not copied.** The Android app could not be installed here, so the UI follows a standard mobile social feed: card feed, gradient initial avatars, like/comment action bar, bottom navigation on phones. |

## Step 2 — Features

| Requirement | Where it is satisfied | Status |
| --- | --- | --- |
| Signup and login with email + password | `backend/src/controllers/auth.controller.js` (`signup`, `login`), `backend/src/routes/auth.routes.js`, `frontend/src/pages/Signup.jsx`, `Login.jsx` | Done. bcrypt hashing, JWT issued on both, duplicate email/username rejected with 409. |
| Store user details in MongoDB | `backend/src/models/User.js` → collection `users` | Done. |
| Create post: text, image, or both | `backend/src/models/Post.js` (pre-validate rule), `post.controller.js` (`createPost`), `frontend/src/components/Composer.jsx` | Done. |
| Both fields not mandatory — either one is enough | Same pre-validate rule; API rejects only a post with neither | Done. Tested: text-only, image-only and combined posts all succeed; empty post returns 400. |
| All posts from all users in a public feed | `post.controller.js` (`listPosts`), `frontend/src/pages/Feed.jsx` | Done. `GET /api/posts` needs no auth. |
| Feed shows username, post content, likes and comments count | `Post.toPublicJSON`, `frontend/src/components/PostCard.jsx` | Done. Each card shows `@username`, relative time, text, image, `N likes`, `N comments`. |
| Other users can like or comment on any post | `post.controller.js` (`toggleLike`, `addComment`) | Done. Any logged-in user, on any post, including their own. |
| Show total likes and comments | `likesCount` / `commentsCount` in `toPublicJSON`; rendered in `PostCard` | Done, and updated optimistically so the number changes on tap. |
| Save the usernames of people who liked or commented | `Post.likes[].username`, `Post.comments[].username` (denormalised on write in `toggleLike` / `addComment`); feed renders "Liked by @meera and @rahul.dev" and each comment author | Done. |

## Step 3 — Tech stack

| Requirement | Where it is satisfied | Status |
| --- | --- | --- |
| Frontend: React.js | `frontend/` — React 18 + Vite | Done. |
| Backend: Node.js + Express | `backend/` — Express 4, ESM | Done. |
| Database: MongoDB | Mongoose 8, `backend/src/config/db.js` | Done. Works with local MongoDB or Atlas. |
| Styling: MUI / React Bootstrap / basic CSS, **no Tailwind** | `frontend/src/styles.css` — hand-written CSS | Done. No Tailwind dependency, no utility classes; `tailwind` appears nowhere in the source. |
| Optional: React Native instead of React.js | – | Not used; the web React version was chosen. |

## Step 4 — Project guidelines

| Requirement | Where it is satisfied | Status |
| --- | --- | --- |
| Simple, clean UI inspired by the TaskPlanet social feed | `styles.css`, screenshots in `docs/screenshots/` | Done. |
| Only two MongoDB collections — one for users, one for posts | `models/User.js` → `users`, `models/Post.js` → `posts`; likes and comments are embedded subdocuments | Done. The API smoke test asserts the database holds exactly `posts,users`. |
| Basic auth flow: signup → login → create post → view feed | `frontend/src/context/AuthContext.jsx`, `pages/*`, `backend/src/middleware/auth.js` | Done. Verified end to end in a browser. |
| Like and comment updates reflect instantly in the UI | Optimistic updates in `frontend/src/pages/Feed.jsx` (`handleLike`, `handleComment`) with rollback on failure | Done. Verified: count changes on tap before the request returns. |

## Step 5 — Deliverables

| Requirement | Status | What is left |
| --- | --- | --- |
| Public GitHub repository with separate `frontend` and `backend` folders | **Prepared, not published.** `.gitignore` is in place and the folder layout already matches. | Run the "Publish the repository on GitHub" steps in `README.md`. Creating the repo and pushing is your account, so it was deliberately left for you. |
| Deployment: frontend Vercel/Netlify, backend Render, database MongoDB Atlas | **Prepared, not deployed.** Config is deployment-ready: `PORT` from env, `CORS_ORIGIN` allow-list, `/api/health`, `frontend/vercel.json`, `frontend/public/_redirects`, `VITE_API_URL` support. | Follow the Render / Atlas / Vercel sections in `README.md`. Deploying to your accounts was out of scope for this build. |
| Fill the Round 1 Task Submission Form | **Not done — yours to do.** | The document's copy reads "(TASK FORM LINK)", a placeholder. Open the document and use the real form link; the HR email says the form is attached to the document. |
| Deadline 21 Dec 2026 | – | The document gives a date but no time or timezone. Treat it as end of day IST on 21 Dec and submit earlier if you can. |

## Bonus points

| Bonus | Where | Status |
| --- | --- | --- |
| Clean and modern UI | `styles.css` (gradient accents, card feed, gradient avatars, skeletons, toasts, lightbox) | Done. |
| Responsive and optimised layout | `@media (max-width: 640px)` rules, mobile bottom nav, `env(safe-area-inset-bottom)`, images capped at 1200px client side | Done. Checked at 390×844 and 1440×1000. |
| Efficient pagination logic | `backend/src/utils/cursor.js` + `listPosts`: keyset cursor on `(createdAt, _id)`, indexed, `limit + 1` trick instead of `count()`; infinite scroll in `Feed.jsx` | Done. `skip`/`limit` was avoided on purpose. |
| Well-structured and reusable code | Controllers / routes / models / middleware / utils split; `Avatar`, `PostCard`, `Composer`, `Toast`, `Icons` components; `api.js` as the single network layer | Done. |
| Code comments and best practices | Comments on every non-obvious decision; server-side validation of every input; JSON errors with correct status codes; `.env.example` files; no secrets committed | Done. |

## What was verified, and how

**Automated API test — `cd backend && npm run smoke` → 41/41 checks pass** (real Express app
against an in-memory MongoDB): health, signup, duplicate email/username, input validation,
login, wrong password, JWT required/bad token, text-only / image-only / combined posts,
empty post rejected, non-image payload rejected, public feed, newest-first ordering, cursor
pagination without overlap, last page flag, invalid cursor, like on/off, two users liking,
`likedByMe` per viewer, comment create/validation, feed shows comment usernames, 404 on a
missing post, unknown route, and **exactly two collections in the database**.

**Browser test — 20/20 checks pass** (headless Chrome against the running app): guest can
read the feed and sees the sign-up prompt, guest Like redirects to login, signup logs in,
text post appears at the top, image is compressed (28 KB preview) and published, like
updates instantly, comment posts with the username, image lightbox opens, infinite scroll
loads page 2 (10 → 13 posts), end-of-feed message, mobile bottom nav appears at 390px,
logout returns to guest state, login works, wrong password shows a clear error, no
unexpected console errors.

**Production-build test — 9/9 checks pass** (the built `dist/` served statically on a
different port from the API, so requests really cross origins): feed loads, requests go to
the API origin and not the static host, signup preflight `OPTIONS 204` + `POST 201`, create
post, like, comment, deep link `/login` serves the SPA instead of a 404, no failed API
responses, no console errors.

## Not verified, and why

- **A real MongoDB Atlas cluster** — no Atlas credentials were used. Mongoose code paths are
  identical for local and Atlas; the connection string is the only difference.
- **A real deployment on Render / Vercel** — out of scope (your accounts).
- **CORS between the real Render and Vercel domains** — exercised locally between two
  different ports (`:4173` static build calling `:5000` API), which is the same code path,
  but not against the actual hosts.
- **The TaskPlanet app's actual Social Page design** — the app was not installed, so the UI
  is a reasonable interpretation of a mobile social feed, not a copy.
- **The real submission form** — the document contains a placeholder instead of a URL.

## Ambiguities in the document, and how they were resolved

1. **"(TASK FORM LINK)" is a placeholder.** The document has no usable form URL in the text
   I read. The email says the form is attached to the document, so the link probably exists
   as a hyperlink on that line. **You need to open the document and copy it.** If it is
   genuinely missing, email hr@triplewsols.com before the deadline.
2. **"Only two MongoDB collections" vs. saving likes and comments.** Separate
   `likes`/`comments` collections would violate the two-collection rule, so they are
   embedded in the post document. This is the only reading that satisfies both lines of the
   brief.
3. **Images with no file storage in the stack.** No S3/Cloudinary is listed, and Render's
   free disk is ephemeral, so images are compressed in the browser and stored as base64 on
   the post (2 MB cap). If the reviewers expect an upload service, this is the one place a
   different choice could be made.
4. **"Public feed".** Read as: readable by anyone, including logged-out visitors. Posting,
   liking and commenting still require an account, per the signup → login → create post →
   view feed flow in Step 4.
5. **"Both fields should not be mandatory (either one is enough)".** Read as: at least one
   of text or image is required. An entirely empty post is rejected.
6. **Deadline granularity.** "Deadline: 21 Dec 2026" has no time or timezone.
7. **Deployment hosts.** Vercel/Render/Atlas were used in the instructions because that is
   the first option listed; Netlify works too and the `_redirects` file is already included.
8. **TaskPlanet UI inspiration.** Without the app installed, "inspired by" was interpreted
   as a familiar mobile social layout rather than a pixel copy.
