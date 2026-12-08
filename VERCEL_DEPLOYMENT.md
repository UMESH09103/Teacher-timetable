# Deploying EduTime to Vercel (Frontend + Backend)

This repository is configured so you can deploy **both the React/Vite frontend and the Express/MongoDB backend on Vercel** using either of two setups:

1. **Option 1 (Recommended): Single Full-Stack Project** — serves the frontend from Vercel's CDN and the Express API under `/api/*` on the same domain (no `VITE_API_URL` or cross-origin setup required).
2. **Option 2: Two Separate Vercel Projects** — deploys `frontend` and `backend` as independent Vercel projects from the same repository.

---

## Prerequisites

1. **MongoDB Atlas cluster** with a connection string (`MONGO_URI`).
2. **MongoDB Atlas Network Access**: Add `0.0.0.0/0` to **Network Access -> IP Access List** in Atlas so Vercel serverless functions can connect from dynamic IP addresses.
3. *(Optional)* Seed your Atlas database once from your local machine if it is empty:
   ```bash
   npm run seed
   ```

---

## Option 1 (Recommended): Single Full-Stack Vercel Project

The root [`vercel.json`](./vercel.json) and [`api/index.mjs`](./api/index.mjs) handle building `frontend/dist` and routing `/api/*` requests to the Express serverless handler.

### Vercel Dashboard Setup
1. Go to [vercel.com/new](https://vercel.com/new) and import your repository.
2. Keep **Root Directory** as `.` (repository root).
3. `vercel.json` automatically configures:
   - **Install Command**: `npm --prefix backend install && npm --prefix frontend install`
   - **Build Command**: `npm --prefix frontend run build`
   - **Output Directory**: `frontend/dist`
4. Add **Environment Variables**:

   | Key | Value | Required |
   | :--- | :--- | :--- |
   | `NODE_ENV` | `production` | Yes |
   | `MONGO_URI` | Your MongoDB Atlas connection string | Yes |
   | `JWT_SECRET` | Long random secret string for JWT signing | Yes |

   *(Do **not** set `VITE_API_URL` in Option 1; the frontend automatically uses `/api` in production.)*

5. Click **Deploy**.
6. Verify after deployment:
   - Frontend: `https://<your-project>.vercel.app/`
   - Backend health check: `https://<your-project>.vercel.app/api/health`

---

## Option 2: Separate Frontend & Backend Vercel Projects

If you prefer separate deployments and URLs for frontend and backend, create **two Vercel projects** linked to the same repository.

### 1. Deploy the Backend Project
1. Import the repository in Vercel and set **Root Directory** to `backend`.
2. Vercel uses [`backend/vercel.json`](./backend/vercel.json) and [`backend/api/index.js`](./backend/api/index.js).
3. Add **Environment Variables**:

   | Key | Value | Required |
   | :--- | :--- | :--- |
   | `NODE_ENV` | `production` | Yes |
   | `MONGO_URI` | Your MongoDB Atlas connection string | Yes |
   | `JWT_SECRET` | Long random secret string | Yes |
   | `CLIENT_URL` | `https://<your-frontend>.vercel.app` | Recommended |

4. Deploy and test `https://<your-backend>.vercel.app/api/health`.

### 2. Deploy the Frontend Project
1. Import the same repository again in Vercel and set **Root Directory** to `frontend`.
2. Vercel auto-detects **Vite** (`npm run build` -> `dist`), and [`frontend/vercel.json`](./frontend/vercel.json) enables SPA routing fallback to `/index.html`.
3. Add **Environment Variables**:

   | Key | Value | Required |
   | :--- | :--- | :--- |
   | `VITE_API_URL` | `https://<your-backend>.vercel.app/api` | Yes |

4. Deploy and open `https://<your-frontend>.vercel.app`.

---

## Files Added/Updated for Vercel

- [`vercel.json`](./vercel.json) — Root full-stack build, output directory (`frontend/dist`), and `/api` + SPA rewrites.
- [`api/index.mjs`](./api/index.mjs) — Root Vercel serverless entrypoint importing the Express app.
- [`backend/vercel.json`](./backend/vercel.json) & [`backend/api/index.js`](./backend/api/index.js) — Standalone backend Vercel project support.
- [`frontend/vercel.json`](./frontend/vercel.json) — Standalone frontend SPA rewrite config.
- [`backend/utils/vercelHandler.js`](./backend/utils/vercelHandler.js) — Preserves rewritten paths and query strings before invoking Express.
- [`backend/config/db.js`](./backend/config/db.js) — Caches MongoDB connections across warm serverless invocations.
- [`backend/server.js`](./backend/server.js) — Exports the Express `app` cleanly for serverless (`VERCEL=1`) while keeping Render and local development unchanged.
- [`.vercelignore`](./.vercelignore) — Excludes `node_modules`, `.env`, local `dist`, logs, and scratch files from CLI uploads.
