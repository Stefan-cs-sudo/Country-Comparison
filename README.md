# Country Comparison

Explore country facts, compare up to three countries side by side, and save a shortlist with personal notes.

**Live app:** [country-comparison-mu.vercel.app](https://country-comparison-2rvdjoqnb-deacstefancs-2518.vercel.app/)

## Stack

- React and TypeScript, built with Vite
- React Router for page navigation
- Material UI for components and the app theme
- React Compiler enabled through the Vite React plugin's Babel preset (with react-compiler we can stop using useMemo or useCallback )
- Oxlint for linting (TypeScript, React, accessibility, and Unicorn rules)
- Vitest and Testing Library for tests

## Country data and REST API

Country data comes from the [REST Countries v5 API](https://restcountries.com/docs/countries). The API requires a key, so the browser does **not** call it directly:

1. The app requests `/api/countries` on the same origin.
2. Vercel runs [`api/countries.ts`](./api/countries.ts) as a serverless function. It reads `REST_COUNTRIES_API_KEY` from the server environment and adds the bearer authorization header to its request to REST Countries.
3. The function returns the paginated country data to the app. The frontend maps the v5 response into the app's country model. If a record has no alpha-3 code, it uses alpha-2 when available.

The REST Countries API is an external service; Vercel hosts this project's secure proxy and frontend. The key must be added as `REST_COUNTRIES_API_KEY` in Vercel's **Production** environment variables. For local development, create an ignored `.env.local` file with:

```env
REST_COUNTRIES_API_KEY=your_api_key
```

Never add the key to browser code or give it a `VITE_` prefix.

## Run locally

```sh
npm ci
npm run dev
```

Useful checks:

```sh
npm run test:run
npm run lint
npm run build
```
