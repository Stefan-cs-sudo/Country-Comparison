# Country Explorer

React, Vite and MUI frontend with a local Express 5 API, Prisma 7 and PostgreSQL.
The API proxies and normalizes REST Countries v5 data. Your shortlist (including
notes) and current comparison are stored in PostgreSQL.

## Local setup

Requirements: Node.js supported by Prisma 7, PostgreSQL 19, and a REST Countries
v5 API key. Create an empty PostgreSQL database named `country_explorer` and a
user with permission to access it. Use your actual PostgreSQL credentials below.

1. In `server`, copy `.env.example` to `.env` (or update your existing `.env`):

   ```env
   DATABASE_URL="postgresql://postgres:your_password@localhost:5432/country_explorer?schema=public"
   PORT=3001
   REST_COUNTRIES_API_KEY=your_api_key
   ```

   URL-encode special characters in the database username and password. Keep
   `.env` private; never put the API key in a `VITE_` variable.

2. In a terminal, install and initialize the server:

   ```powershell
   cd server
   npm ci
   npm run db:deploy
   npm run db:seed
   npm run dev
   ```

   The seed initializes the comparison only if absent; it does not erase data.
   To create a new development migration after editing the schema, use
   `npm run db:migrate`.

3. In a second terminal:

   ```powershell
   cd client
   npm ci
   npm run dev
   ```

Open the Vite URL printed in the second terminal. Vite forwards `/api` requests
to the server on `127.0.0.1:3001`; change `client/vite.config.ts` if you change
the server port. The production frontend also needs a same-origin reverse proxy
to the Express API.

The database contains one shared shortlist and comparison for this local
installation. There is no login or per-user isolation. Existing browser
localStorage is left untouched and is not imported.

## API

- `GET /api/health`: server process health (does not test the database).
- `GET /api/countries?limit=100&offset=0`: normalized countries and pagination metadata.
- `GET /api/saved` / `PUT /api/saved`: read or replace
  `{ "entries": [{ "code": "JPN", "note": "Visit", "savedAt": "2026-01-01T00:00:00.000Z" }] }`.
- `GET /api/comparisons` / `PUT /api/comparisons`: read or replace
  `{ "codes": ["JPN", "FRA"] }`, with up to three unique codes.

Writes replace the complete list; simultaneous browser sessions can overwrite
each other's changes. Keep this unauthenticated service local.

## Checks

Run `npm test` in `server`; run `npm run test:run`, `npm run lint`, and
`npm run build` in `client`.
