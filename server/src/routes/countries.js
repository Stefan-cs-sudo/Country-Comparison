import { Router } from 'express';
import { countryCode } from '../middleware/validation.js';
import { fetchCountries } from '../services/countries.js';

async function loadAll(loadCountries) {
  const countries = [];
  let offset = 0;
  for (;;) {
    const { data } = await loadCountries(100, offset);
    countries.push(...data.objects);
    if (!data.meta.more) return countries;
    const { count, offset: pageOffset } = data.meta;
    if (!Number.isSafeInteger(count) || count <= 0 ||
        !Number.isSafeInteger(pageOffset) || pageOffset < 0 ||
        !Number.isSafeInteger(pageOffset + count) || pageOffset + count <= offset) {
      const error = new Error('REST Countries returned invalid pagination metadata.');
      error.status = 502;
      throw error;
    }
    offset = pageOffset + count;
  }
}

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
    const filters = [req.query.q, req.query.region, req.query.language];
    if (limit === null || offset === null || filters.some(
      (value) => value !== undefined && (typeof value !== 'string' || value.length > 120),
    )) {
      return res.status(400).json({ error: 'Invalid country search parameters.' });
    }
    const [query, region, language] = filters.map((value) => (value ?? '').trim().toLowerCase());
    if (!query && !region && !language) return res.json(await loadCountries(limit, offset));
    const countries = (await loadAll(loadCountries)).filter((country) =>
      (!query || [country.commonName, country.officialName, ...country.capitals]
        .some((value) => value.toLowerCase().includes(query))) &&
      (!region || country.region.toLowerCase() === region) &&
      (!language || country.languages.some((value) => value.toLowerCase() === language)),
    );
    const objects = countries.slice(offset, offset + limit);
    res.json({
      data: { objects, meta: { total: countries.length, count: objects.length, limit, offset,
        more: offset + objects.length < countries.length } },
    });
  });
  router.get('/:code', async (req, res) => {
    const code = countryCode.safeParse(req.params.code);
    if (!code.success) return res.status(400).json({ error: 'Invalid country code.' });
    const country = (await loadAll(loadCountries)).find((item) => item.code === code.data);
    if (!country) return res.status(404).json({ error: 'Country not found.' });
    res.json({ country });
  });
  return router;
}
