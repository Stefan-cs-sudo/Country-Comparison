import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { fetchCountries, normalizeCountry } from '../src/services/countries.js';

let entries = [];
let codes = [];
const prisma = {
  savedCountry: {
    findMany: async () => entries.map(({ position: _position, ...entry }) => entry),
    deleteMany: async () => { entries = []; },
    createMany: async ({ data }) => { entries = data; },
  },
  comparison: {
    findUnique: async () => ({ codes }),
    upsert: async ({ update }) => { codes = update.codes; },
  },
};
prisma.$transaction = async (fn) => fn(prisma);

let server;
let base;
before(async () => {
  server = createApp(prisma, async (limit, offset) => ({ data: { limit, offset } }))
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

test('saved entries and comparisons round trip and reject invalid updates', async () => {
  const saved = [{ code: 'jpn', note: 'Visit', savedAt: '2026-01-01T00:00:00.000Z' }];
  assert.equal((await put('/api/saved', { entries: saved })).status, 200);
  assert.deepEqual(await (await fetch(`${base}/api/saved`)).json(), {
    entries: [{ ...saved[0], code: 'JPN' }],
  });
  assert.equal((await put('/api/saved', { entries: [saved[0], saved[0]] })).status, 400);
  assert.equal((await put('/api/saved', { entries: [{ ...saved[0], note: 'a'.repeat(121) }] })).status, 400);
  assert.equal((await (await fetch(`${base}/api/saved`)).json()).entries.length, 1);
  assert.equal((await put('/api/saved', { entries: [] })).status, 200);
  assert.deepEqual(await (await fetch(`${base}/api/saved`)).json(), { entries: [] });

  assert.equal((await put('/api/comparisons', { codes: ['jpn', 'FRA'] })).status, 200);
  assert.deepEqual(await (await fetch(`${base}/api/comparisons`)).json(), { codes: ['JPN', 'FRA'] });
  assert.equal((await put('/api/comparisons', { codes: ['JPN', 'jpn'] })).status, 400);
  assert.equal((await put('/api/comparisons', { codes: ['JPN', 'FRA', 'USA', 'CAN'] })).status, 400);
  assert.deepEqual(await (await fetch(`${base}/api/comparisons`)).json(), { codes: ['JPN', 'FRA'] });
});

test('pagination is validated and malformed JSON is reported', async () => {
  assert.equal((await fetch(`${base}/api/countries?limit=101`)).status, 400);
  assert.equal((await fetch(`${base}/api/countries?offset=-1`)).status, 400);
  assert.deepEqual(await (await fetch(`${base}/api/countries?limit=5&offset=2`)).json(), {
    data: { limit: 5, offset: 2 },
  });
  const response = await fetch(`${base}/api/comparisons`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: '{',
  });
  assert.equal(response.status, 400);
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
