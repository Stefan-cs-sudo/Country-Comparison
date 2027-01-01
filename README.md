# Country Explorer

React, Vite and MUI frontend with a local Express 5 API, Prisma 7 and PostgreSQL.
The server normalizes REST Countries v5 data and stores it in PostgreSQL alongside
your shortlist (including notes) and named comparisons.

## Local setup

Requirements: Node.js supported by Prisma 7, PostgreSQL 19, and a REST Countries
v5 API key. Create a PostgreSQL database named `country_explorer` and a user
with permission to access it. Use your actual PostgreSQL credentials below.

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

   The seed checks the database connection without changing data. To create a
   new development migration after editing the schema, use `npm run db:migrate`.
   When upgrading an existing installation, run `npm run db:generate` after
   pulling schema changes, then `npm run db:deploy` before starting the server.
   The freshness migration marks old zero population and area values as unknown
   because earlier versions also used zero for missing data. The next successful
   refresh restores genuine zeroes; shortlist entries are not modified.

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

On startup, the server fetches all country pages before serving requests. It
refreshes the database every 24 hours while running; failed refreshes retain
the previous snapshot and retry after five minutes. Check the server logs for
refresh errors. If the first refresh fails and the database has no countries,
the countries API returns an error until a refresh succeeds. Refreshing
countries does not remove favourites or named comparisons. The server must
be running for scheduled refreshes to occur.

The database contains a shared shortlist and named comparison sets for this
local installation. There is no login or per-user isolation. The current,
unsaved selection is held in browser session storage; save it explicitly to
keep a named comparison. Existing localStorage is left untouched and is not
imported.

Shortlist notes can contain up to 120 characters. The shortlist shows when a
note is saved or when a failed save needs to be retried.

## API

- `GET /api/health`: server process health (does not test the database).
- `GET /api/countries?limit=100&offset=0&q=tokyo&region=Asia&language=Japanese`:
  normalized countries and pagination metadata. Filters are optional and
  combined; name/capital search is a case-insensitive substring, and region and
  language are case-insensitive exact matches.
- `GET /api/countries/:code`: one normalized country.
- `GET /api/saved`: list favourites.
- `POST /api/saved`: add `{ "code": "JPN", "note": "Visit" }`.
- `PUT /api/saved/:code`: idempotently save a country with `{ "note": "Visit" }`.
- `PATCH /api/saved/:code`: change its note with `{ "note": "Visit" }`.
- `DELETE /api/saved/:code`: remove a favourite.
- `GET /api/comparisons` and `GET /api/comparisons/:id`: list or read sets.
- `POST /api/comparisons` and `PUT /api/comparisons/:id`: create or replace a
  named set, e.g. `{ "name": "Trip", "codes": ["JPN", "FRA"] }`.
- `DELETE /api/comparisons/:id`: remove a set.

The API uses the upstream alpha-3 country code, falling back to alpha-2 when
alpha-3 is absent. If the upstream later changes which codes are available,
previously saved fallback identifiers may need manual reconciliation.
Records without either country code are logged and excluded from the catalogue.
Search and detail API calls read the stored catalogue; the frontend also
filters its already-loaded list locally. Keep this unauthenticated service
local: data is shared and concurrent updates to the same set can overwrite one
another.

The explorer shows the last successful catalogue refresh, not the date when
each individual statistic was measured. The upstream data does not provide
measurement years for these fields, so comparisons may combine different years.
Population and area bars are relative to the largest available value among
the selected countries. Missing values are excluded from the differences.

## Presentation rehearsal

1. Start PostgreSQL and the server, then the client. Check the explorer source
   and refresh time, filter countries, and compare two or three of them.
2. Save a country and note; wait for confirmation, restart the app, and verify
   they are still present. Use a disposable entry rather than someone else's data.
3. If the upstream service is unavailable, the server uses its last stored
   snapshot; check the refresh logs and date. On a fresh database without a
   snapshot, use the explorer's bundled starter data after the error appears.
   Saved entries still require the local database and API.
4. Rehearse on a narrow screen and with a keyboard. Focus the comparison table
   and use horizontal scrolling to inspect all columns.
5. Keep screenshots or a recording as a backup and explain that saved data is
   shared locally, not isolated by user.

## Checks

Run `npm test` in `server`; run `npm run test:run`, `npm run lint`, and
`npm run build` in `client`.

PostgreSQL integration tests are skipped unless `TEST_DATABASE_URL` is set. Use
a test database whose user can create and drop schemas; the test creates and
removes an isolated schema and verifies migrations, constraints and CRUD:

```powershell
$env:TEST_DATABASE_URL = 'postgresql://user:password@localhost:5432/test_database'
npm test
```
