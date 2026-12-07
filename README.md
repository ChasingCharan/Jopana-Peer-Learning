# Jopana Academy – Peer Learning System

Students ask doubts pinned to a course, a video and a timestamp. Peers in the same cohort answer and upvote, the student who asked accepts the answer that helped, and trainers verify answers. Notifications go out through signed webhooks. All people and data are mock.

```text
client/   React 18 + Vite (JavaScript)        → host on Vercel or Netlify
server/   Node.js + Express, MVC (JavaScript)  → host on Render or Railway
          PostgreSQL                          → Neon, Render, Railway, Supabase…
```

## Backend structure (MVC)

```text
server/
├── db/schema.sql, db/seed.sql     tables + mock data
├── scripts/db-setup.js            npm run db:setup  (creates tables, loads data)
├── src/
│   ├── server.js / app.js         Express app (CORS, JSON, routes, errors)
│   ├── config/                    env + pg Pool
│   ├── routes/                    URL → middleware → controller
│   ├── controllers/               read the request, call services, send JSON
│   ├── services/                  business logic (doubts, courses, scope, webhooks, notifications, translate)
│   ├── models/                    SQL only (users, courses, doubts, answers, notifications)
│   ├── policies/visibility.js     who can see / do what
│   ├── middleware/                auth (JWT), zod validation, error handler
│   └── utils/                     HMAC signatures, YouTube ids, HttpError
└── tests/                         node:test – visibility rules, signatures, API accept/verify
```

## Frontend structure

```text
client/src/
├── api/client.js        every call to the REST API
├── context/AuthContext  demo user + token
├── pages/               Home, Learn, Video, Doubts, DoubtDetail, Trainer, Notifications
├── components/          Header, DoubtCard, LessonPlayer (YouTube), Translatable
└── utils/format.js
```

## REST API (`/api/v1`)

Auth: `POST /session { userId }` returns a token; send `Authorization: Bearer <token>`. Errors are `{ "error": "..." }` with 400/401/403/404.

| Method | Path | Body / query |
| --- | --- | --- |
| GET | /session | |
| POST | /session | `{ userId }` |
| GET | /users | |
| PATCH | /me/language | `{ language }` |
| GET | /courses | |
| GET | /videos/:id | |
| POST | /videos/:id/complete | |
| GET | /doubts | `?courseId=&videoId=` |
| POST | /doubts | `{ videoId, timestampSec, body }` |
| GET / DELETE | /doubts/:id | |
| POST | /doubts/:id/answers | `{ body }` |
| POST | /doubts/:id/me-too | |
| POST | /answers/:id/vote, /accept, /verify | |
| DELETE | /answers/:id | |
| GET | /trainer/inbox | |
| GET | /notifications | |
| POST | /notifications/read | |
| POST | /translate | `{ kind: "doubt" or "answer", id }` |
| POST | /webhooks/notifications | signed with `x-jopana-signature` (HMAC-SHA256) |

## Run locally

```bash
# 1. database in Docker (schema + mock data load automatically on first start)
cd server && cp .env.example .env     # DATABASE_URL already points at the Docker database
npm run db:docker                     # postgres:16 on localhost:5432 (user/pass/db: jopana)
npm install && npm run dev            # API on http://localhost:4000
# npm run db:docker:reset  → wipe and reload the mock data;  npm run db:docker:stop → stop it
# (no Docker? create a database yourself, set DATABASE_URL, run npm run db:setup)

# 2. front end (new terminal)
cd client && cp .env.example .env     # VITE_API_URL=http://localhost:4000
npm install && npm run dev            # http://localhost:5173

# tests (DATABASE_URL set → also runs the API tests; it resets the database)
cd server && npm test
```

## Deploy

**Database (Neon, free):** create a project, copy the connection string. Run `npm run db:setup` once from `server/` with `DATABASE_URL` set to it and `DATABASE_SSL=true`.

**Backend (Render):** New → Web Service → this repo. Root directory `server`, build `npm install`, start `npm start`. Environment: `DATABASE_URL`, `DATABASE_SSL=true`, `JWT_SECRET`, `WEBHOOK_SIGNING_SECRET`, `PUBLIC_API_URL=https://<your-api>.onrender.com`, `CORS_ORIGIN=https://<your-frontend>.vercel.app`, optional `OPENAI_API_KEY` for translation. Railway works the same way.

**Frontend (Vercel):** New Project → this repo. Root directory `client`, framework Vite. Environment: `VITE_API_URL=https://<your-api>.onrender.com`. `vercel.json` (and `public/_redirects` for Netlify) makes page refreshes work.

After both are live, put the front-end URL into the backend's `CORS_ORIGIN`.
