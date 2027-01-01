import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { fetchCountries, normalizeCountry } from '../src/services/countries.js';
import { syncCountries } from '../src/services/countrySync.js';

let server;
let base;
const countries = [{
  code: 'FRA', commonName: 'France', officialName: 'French Republic',
  capitals: ['Paris'], region: 'Europe', languages: ['French'], lastRefreshedAt: new Date('2026-12-30T12:00:00Z'),
}, {
  code: 'JPN', commonName: 'Japan', officialName: 'Japan',
  capitals: ['Tokyo'], region: 'Asia', languages: ['Japanese'], lastRefreshedAt: new Date('2026-12-30T12:00:00Z'),
}];
const saved = new Map([
  ['JPN', { code: 'JPN', note: '', savedAt: new Date('2026-01-01T00:00:00.000Z'), position: 0 }],
]);
before(async () => {
  const prisma = {
    country: {
      findMany: async () => countries,
      findUnique: async ({ where }) => countries.find(({ code }) => code === where.code) ?? null,
      count: async () => countries.length,
    },
    savedCountry: {
      findMany: async () => [...saved.values()],
      updateMany: async ({ where, data }) => {
        const entry = saved.get(where.code);
        if (!entry) return { count: 0 };
        Object.assign(entry, data);
        return { count: 1 };
      },
      findUnique: async ({ where }) => saved.get(where.code) ?? null,
    },
  };
  server = createApp(prisma)
    .listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));

async function put(path, body) {
  return fetch(`${base}${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

test('pagination is validated and malformed JSON is reported', async () => {
  assert.equal((await fetch(`${base}/api/countries?limit=101`)).status, 400);
  assert.equal((await fetch(`${base}/api/countries?offset=-1`)).status, 400);
  const page = await (await fetch(`${base}/api/countries?limit=5&offset=2`)).json();
  assert.equal(page.data.meta.offset, 2);
  const response = await fetch(`${base}/api/comparisons`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: '{',
  });
  assert.equal(response.status, 400);
});

test('country search and details use the stored catalogue', async () => {
    const result = await (await fetch(`${base}/api/countries?q=tokyo&region=asia&language=japanese`)).json();
    assert.deepEqual(result.data.objects.map((country) => country.code), ['JPN']);
    assert.equal(result.data.meta.lastRefreshedAt, '2026-12-30T12:00:00.000Z');
    assert.equal('lastRefreshedAt' in result.data.objects[0], false);
    const detail = await (await fetch(`${base}/api/countries/fra`)).json();
    assert.equal(detail.country.commonName, 'France');
    assert.equal((await fetch(`${base}/api/countries/USA`)).status, 404);
    assert.equal((await fetch(`${base}/api/countries/123`)).status, 400);
});

test('sync fetches every page before replacing the stored catalogue', async () => {
  let stored = [{ code: 'OLD' }];
  const offsets = [];
  const prisma = {
    $transaction: async (run) => {
      const next = [...stored];
      await run({ country: {
        deleteMany: async () => { next.length = 0; },
        createMany: async ({ data }) => { next.push(...data); },
      } });
      stored = next;
    },
  };
  const load = async (_limit, offset) => {
    offsets.push(offset);
    return { data: { objects: [countries[offset]], meta: { count: 1, offset, more: offset === 0 } } };
  };
  assert.equal(await syncCountries(prisma, load), 2);
  assert.deepEqual(offsets, [0, 1]);
  assert.ok(stored[0].lastRefreshedAt instanceof Date);
  assert.equal(stored[0].lastRefreshedAt, stored[1].lastRefreshedAt);
  assert.deepEqual(stored.map(({ lastRefreshedAt, ...country }) => country),
    countries.map(({ lastRefreshedAt, ...country }) => country));
  const successfulSnapshot = stored;

  await assert.rejects(syncCountries(prisma, async (_limit, offset) => {
    if (offset > 0) throw new Error('Upstream unavailable');
    return { data: { objects: [countries[0]], meta: { count: 1, offset, more: true } } };
  }), /Upstream unavailable/);
  assert.deepEqual(stored, successfulSnapshot);
  await assert.rejects(syncCountries(prisma, async () => ({
    data: { objects: [], meta: { count: 0, offset: 0, more: false } },
  })), /empty country catalogue/);
  assert.deepEqual(stored, successfulSnapshot);
  await assert.rejects(syncCountries(prisma, async (_limit, offset) => ({
    data: { objects: [countries[0]], meta: { count: 1, offset, more: offset === 0 } },
  })), /duplicate country code/);
  assert.deepEqual(stored, successfulSnapshot);
  await assert.rejects(syncCountries(prisma, async () => ({
    data: { objects: [countries[0]], meta: { count: 1, offset: 1, more: false } },
  })), /invalid pagination metadata/);
  assert.deepEqual(stored, successfulSnapshot);
  await assert.rejects(syncCountries(prisma, async () => ({
    data: { objects: [countries[0]], meta: { count: 1, offset: 0, total: 2, more: false } },
  })), /incomplete country catalogue/);
  assert.deepEqual(stored, successfulSnapshot);
});

test('sync counts uncoded records for pagination while excluding them from storage', async () => {
  const previous = process.env.REST_COUNTRIES_API_KEY;
  process.env.REST_COUNTRIES_API_KEY = 'test-key';
  const offsets = [];
  let stored;
  const prisma = {
    $transaction: async (run) => run({ country: {
      deleteMany: async () => {},
      createMany: async ({ data }) => { stored = data; },
    } }),
  };
  const fetchPage = async (url) => {
    const offset = Number(url.searchParams.get('offset'));
    offsets.push(offset);
    const objects = offset === 0
      ? [{ names: { common: 'England' }, codes: { alpha_2: '', alpha_3: '' } }]
      : [{ names: { common: 'Japan' }, codes: { alpha_3: 'JPN' } }];
    return { ok: true, json: async () => ({
      data: { objects, meta: { count: 1, offset, total: 2, more: offset === 0 } },
    }) };
  };
  try {
    assert.equal(await syncCountries(prisma, (limit, offset) => fetchCountries(limit, offset, fetchPage)), 1);
    assert.deepEqual(offsets, [0, 1]);
    assert.deepEqual(stored.map(({ code }) => code), ['JPN']);
    await assert.rejects(syncCountries(prisma, async () => ({
      data: { objects: [null], meta: { count: 1, offset: 0, total: 1, more: false } },
    })), /empty country catalogue/);
    assert.deepEqual(stored.map(({ code }) => code), ['JPN']);
  } finally {
    if (previous === undefined) delete process.env.REST_COUNTRIES_API_KEY;
    else process.env.REST_COUNTRIES_API_KEY = previous;
  }
});

test('rejects invalid comparison and saved-country inputs', async () => {
    assert.equal((await put('/api/comparisons/1', { name: 'Test', codes: ['JPN', 'jpn'] })).status, 400);
    assert.equal((await put('/api/comparisons/1', { name: 'Test', codes: ['JPN'] })).status, 400);
    assert.equal((await put('/api/comparisons/1', { name: 'Test', codes: ['JPN', 'FRA', 'USA', 'CAN'] })).status, 400);
    assert.equal((await put('/api/saved/JPN', { note: 'a'.repeat(121) })).status, 400);
});

test('saved notes are updated and enforce the 120-character limit', async () => {
  const patch = (code, note) => fetch(`${base}/api/saved/${code}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ note }),
  });
  const note = 'x'.repeat(120);
  assert.equal((await patch('jpn', note)).status, 200);
  assert.equal((await patch('jpn', `${note}x`)).status, 400);
  assert.equal((await patch('FRA', 'Missing')).status, 404);
  const response = await (await fetch(`${base}/api/saved`)).json();
  assert.equal(response.entries.find((entry) => entry.code === 'JPN').note, note);
});

test('upstream records are normalized and alpha-2 codes are supported', () => {
  assert.deepEqual(normalizeCountry({
    names: { common: 'Example' }, codes: { alpha_2: 'ex' },
    population: 100, area: { kilometers: 20 },
    currencies: [{ code: 'EUR', name: 'Euro', symbol: '€' }],
    languages: [{ name: 'French' }],
  }), {
    code: 'EX', commonName: 'Example', officialName: 'Example', flagUrl: '',
    flagAlt: 'Flag of Example', capitals: [], region: 'Other', subregion: 'N/A',
    population: 100, areaKm2: 20, densityPerKm2: 5,
    currencies: ['Euro (€)'], languages: ['French'],
  });
  assert.equal(normalizeCountry({ names: { common: 'Unknown' } }), null);
  const missing = normalizeCountry({ names: { common: 'Example' }, codes: { alpha_3: 'EXA' } });
  assert.equal(missing.population, null);
  assert.equal(missing.areaKm2, null);
  assert.equal(missing.densityPerKm2, null);
  const zero = normalizeCountry({ codes: { alpha_3: 'EXA' }, population: 0, area: { kilometers: 1 } });
  assert.equal(zero.population, 0);
  assert.equal(zero.densityPerKm2, 0);
  const senegal = normalizeCountry({
    names: { common: 'Senegal', official: 'Republic of Senegal' },
    codes: { alpha_3: 'SEN' },
    flag: { url_svg: 'https://flags.restcountries.com/v5/svg/sn.svg', description: 'Flag of Senegal' },
    capitals: [{ name: 'Dakar' }],
    region: 'Africa', subregion: 'Western Africa', population: 18593258,
    area: { kilometers: 196722 },
    currencies: [{ code: 'XOF', name: 'West African CFA franc', symbol: 'Fr' }],
    languages: [{ iso639_3: 'fra', name: 'French' }],
  });
  assert.equal(senegal.code, 'SEN');
  assert.equal(senegal.flagUrl, 'https://flags.restcountries.com/v5/svg/sn.svg');
  assert.deepEqual(senegal.capitals, ['Dakar']);
  assert.deepEqual(senegal.currencies, ['West African CFA franc (Fr)']);
  assert.deepEqual(senegal.languages, ['French']);
  assert.ok(Math.abs(senegal.densityPerKm2 - 94.5) < 0.1);
});

test('upstream errors propagate without exposing response bodies', async () => {
  const previous = process.env.REST_COUNTRIES_API_KEY;
  process.env.REST_COUNTRIES_API_KEY = 'test-key';
  try {
    await assert.rejects(
      fetchCountries(100, 0, async () => ({
        ok: false, status: 401, json: async () => ({ secret: 'private' }),
      })),
      (error) => error.status === 502 && error.message === 'REST Countries returned HTTP 401.',
    );
  } finally {
    if (previous === undefined) delete process.env.REST_COUNTRIES_API_KEY;
    else process.env.REST_COUNTRIES_API_KEY = previous;
  }
});
