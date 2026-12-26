import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { fetchCountries, normalizeCountry } from '../src/services/countries.js';

let server;
let base;
before(async () => {
  const loadCountries = async (limit, offset) => ({
    data: {
      objects: offset === 0 ? [{
        code: 'FRA', commonName: 'France', officialName: 'French Republic',
        capitals: ['Paris'], region: 'Europe', languages: ['French'],
      }] : [{
        code: 'JPN', commonName: 'Japan', officialName: 'Japan',
        capitals: ['Tokyo'], region: 'Asia', languages: ['Japanese'],
      }],
      meta: { limit, offset, count: 1, more: offset === 0 },
    },
  });
  server = createApp({}, loadCountries)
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

test('country search and details filter across upstream pages', async () => {
    const result = await (await fetch(`${base}/api/countries?q=tokyo&region=asia&language=japanese`)).json();
    assert.deepEqual(result.data.objects.map((country) => country.code), ['JPN']);
    const detail = await (await fetch(`${base}/api/countries/fra`)).json();
    assert.equal(detail.country.commonName, 'France');
    assert.equal((await fetch(`${base}/api/countries/USA`)).status, 404);
    assert.equal((await fetch(`${base}/api/countries/123`)).status, 400);
});

test('rejects invalid comparison and saved-country inputs', async () => {
    assert.equal((await put('/api/comparisons/1', { name: 'Test', codes: ['JPN', 'jpn'] })).status, 400);
    assert.equal((await put('/api/comparisons/1', { name: 'Test', codes: ['JPN'] })).status, 400);
    assert.equal((await put('/api/comparisons/1', { name: 'Test', codes: ['JPN', 'FRA', 'USA', 'CAN'] })).status, 400);
    assert.equal((await put('/api/saved/JPN', { note: 'a'.repeat(121) })).status, 400);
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
