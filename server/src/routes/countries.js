import { Router } from 'express';
import { fetchCountries } from '../services/countries.js';

export function countriesRouter(loadCountries = fetchCountries) {
  const router = Router();
  router.get('/', async (req, res) => {
    const parse = (value, fallback, min, max) => {
      if (value === undefined) return fallback;
      if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
      const number = Number(value);
      return Number.isSafeInteger(number) && number >= min && number <= max ? number : null;
    };
    const limit = parse(req.query.limit, 100, 1, 100);
    const offset = parse(req.query.offset, 0, 0, Number.MAX_SAFE_INTEGER);
    if (limit === null || offset === null) {
      return res.status(400).json({ error: 'Invalid country pagination parameters.' });
    }
    res.json(await loadCountries(limit, offset));
  });
  return router;
}
