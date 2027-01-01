import { Router } from 'express';
import { countryCode } from '../middleware/validation.js';

export function countriesRouter(prisma) {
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
    const filters = [req.query.q, req.query.region, req.query.language];
    if (limit === null || offset === null || filters.some(
      (value) => value !== undefined && (typeof value !== 'string' || value.length > 120),
    )) {
      return res.status(400).json({ error: 'Invalid country search parameters.' });
    }
    const allCountries = await prisma.country.findMany();
    if (allCountries.length === 0) {
      return res.status(503).json({ error: 'No country data is available. Check the server refresh logs and retry.' });
    }
    const [query, region, language] = filters.map((value) => (value ?? '').trim().toLowerCase());
    const countries = allCountries.filter((country) =>
      (!query || [country.commonName, country.officialName, ...country.capitals]
        .some((value) => value.toLowerCase().includes(query))) &&
      (!region || country.region.toLowerCase() === region) &&
      (!language || country.languages.some((value) => value.toLowerCase() === language)),
    ).sort((a, b) => a.commonName.localeCompare(b.commonName) || a.code.localeCompare(b.code));
    const objects = countries.slice(offset, offset + limit).map(({ lastRefreshedAt: _lastRefreshedAt, ...country }) => country);
    const lastRefreshedAt = allCountries[0].lastRefreshedAt ?? null;
    res.json({
      data: { objects, meta: { total: countries.length, count: objects.length, limit, offset,
        more: offset + objects.length < countries.length, lastRefreshedAt } },
    });
  });
  router.get('/:code', async (req, res) => {
    const code = countryCode.safeParse(req.params.code);
    if (!code.success) return res.status(400).json({ error: 'Invalid country code.' });
    const country = await prisma.country.findUnique({ where: { code: code.data } });
    if (!country) {
      if (await prisma.country.count() === 0) {
        return res.status(503).json({ error: 'No country data is available. Check the server refresh logs and retry.' });
      }
      return res.status(404).json({ error: 'Country not found.' });
    }
    const { lastRefreshedAt: _lastRefreshedAt, ...details } = country;
    res.json({ country: details });
  });
  return router;
}
