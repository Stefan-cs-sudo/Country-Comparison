import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import pg from 'pg';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { createApp } from '../src/app.js';
import { syncCountries } from '../src/services/countrySync.js';

const connectionString = process.env.TEST_DATABASE_URL;

test('migrations preserve data and CRUD enforces relational membership', {
  skip: !connectionString && 'Set TEST_DATABASE_URL to run PostgreSQL integration tests.',
}, async () => {
  const schema = `country_test_${randomUUID().replaceAll('-', '')}`;
  const quotedSchema = `"${schema}"`;
  const sql = new pg.Client({ connectionString });
  let created = false;
  let prisma;
  let server;
  try {
    await sql.connect();
    await sql.query(`CREATE SCHEMA ${quotedSchema}`);
    created = true;
    await sql.query(`SET search_path TO ${quotedSchema}`);
    const initial = await readFile(new URL('../prisma/migrations/20261224000000_init/migration.sql', import.meta.url), 'utf8');
    const upgrade = await readFile(new URL('../prisma/migrations/20261226000000_named_comparisons/migration.sql', import.meta.url), 'utf8');
    const countryCache = await readFile(new URL('../prisma/migrations/20261228000000_country_cache/migration.sql', import.meta.url), 'utf8');
    const freshness = await readFile(new URL('../prisma/migrations/20261231000000_country_freshness/migration.sql', import.meta.url), 'utf8');
    await sql.query(initial);
    await sql.query(`INSERT INTO "SavedCountry" ("code", "note", "position") VALUES ('JPN', 'Trip', 0)`);
    await sql.query(`INSERT INTO "Comparison" ("id", "codes") VALUES (1, ARRAY['JPN', 'FRA'])`);
    await sql.query(upgrade);
    await sql.query(countryCache);
    await sql.query(`INSERT INTO "countries"
      ("code", "commonName", "officialName", "flagUrl", "flagAlt", "capitals",
       "region", "subregion", "population", "areaKm2", "densityPerKm2", "currencies", "languages")
      VALUES ('OLD', 'Old', 'Old', '', '', ARRAY[]::TEXT[], 'Other', 'N/A', 0, 0, NULL,
        ARRAY[]::TEXT[], ARRAY[]::TEXT[])`);
    await sql.query(freshness);
    const old = await sql.query('SELECT "population", "areaKm2", "lastRefreshedAt" FROM "countries" WHERE "code" = $1', ['OLD']);
    assert.deepEqual(old.rows[0], { population: null, areaKm2: null, lastRefreshedAt: null });
    await sql.query('DELETE FROM "countries" WHERE "code" = $1', ['OLD']);

    prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }, { schema }) });
    server = createApp(prisma).listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    const request = (path, method = 'GET', body) => fetch(`${base}${path}`, {
      method,
      ...(body === undefined ? {} : {
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      }),
    });

    assert.equal((await request('/api/countries')).status, 503);
    const country = {
      code: 'JPN', commonName: 'Japan', officialName: 'Japan',
      flagUrl: '', flagAlt: 'Flag of Japan', capitals: ['Tokyo'],
      region: 'Asia', subregion: 'Eastern Asia', population: 100,
      areaKm2: 10, densityPerKm2: 10, currencies: ['Yen'], languages: ['Japanese'],
    };
    const page = (item) => async () => ({
      data: { objects: [item], meta: { count: 1, offset: 0, more: false } },
    });
    await syncCountries(prisma, page(country));
    assert.deepEqual((await (await request('/api/countries/JPN')).json()).country, country);
    const firstRefresh = (await (await request('/api/countries')).json()).data.meta.lastRefreshedAt;
    assert.ok(!Number.isNaN(Date.parse(firstRefresh)));
    await syncCountries(prisma, page({ ...country, population: 200 }));
    assert.equal((await (await request('/api/countries')).json()).data.objects[0].population, 200);
    await assert.rejects(syncCountries(prisma, async () => { throw new Error('API unavailable'); }));
    assert.equal((await (await request('/api/countries/JPN')).json()).country.population, 200);
    const secondRefresh = (await (await request('/api/countries')).json()).data.meta.lastRefreshedAt;
    await assert.rejects(syncCountries(prisma, async () => { throw new Error('API unavailable'); }));
    assert.equal((await (await request('/api/countries')).json()).data.meta.lastRefreshedAt, secondRefresh);
    await assert.rejects(syncCountries(prisma, page({ ...country, commonName: null })));
    assert.equal((await (await request('/api/countries/JPN')).json()).country.population, 200);

    const favourites = await (await request('/api/saved')).json();
    assert.equal(favourites.entries[0].note, 'Trip');
    const migrated = await (await request('/api/comparisons')).json();
    assert.deepEqual(migrated.comparisons[0], {
      id: 1, name: 'Previous comparison', codes: ['JPN', 'FRA'],
    });
    await assert.rejects(sql.query(
      'INSERT INTO "comparison_members" ("setId", "code", "position") VALUES ($1, $2, $3)',
      [1, 'JPN', 2],
    ), (error) => error.code === '23505');

    assert.equal((await request('/api/saved', 'POST', { code: 'fra', note: 'Paris' })).status, 201);
    assert.equal((await request('/api/saved', 'POST', { code: 'FRA' })).status, 409);
    assert.equal((await request('/api/saved/FRA', 'PATCH', { note: 'Lyon' })).status, 200);
    assert.equal((await (await request('/api/saved')).json()).entries.find((entry) => entry.code === 'FRA').note, 'Lyon');
    assert.equal((await request('/api/saved/FRA', 'PATCH', { note: 'x'.repeat(120) })).status, 200);
    assert.equal((await request('/api/saved/FRA', 'PATCH', { note: 'x'.repeat(121) })).status, 400);
    assert.equal((await (await request('/api/saved')).json()).entries.find((entry) => entry.code === 'FRA').note, 'x'.repeat(120));
    assert.equal((await request('/api/saved/USA', 'PATCH', { note: '' })).status, 404);
    assert.equal((await request('/api/saved/FRA', 'DELETE')).status, 204);
    assert.equal((await request('/api/saved/FRA', 'DELETE')).status, 404);
    assert.equal((await request('/api/saved/USA', 'PUT', { note: 'Visit' })).status, 200);
    assert.equal((await request('/api/saved/USA', 'PUT', { note: 'Visit' })).status, 200);

    const createdResponse = await request('/api/comparisons', 'POST', { name: 'Trip', codes: ['jpn', 'USA'] });
    assert.equal(createdResponse.status, 201);
    const createdSet = (await createdResponse.json()).comparison;
    assert.deepEqual(createdSet.codes, ['JPN', 'USA']);
    assert.equal((await request(`/api/comparisons/${createdSet.id}`)).status, 200);
    const update = await request(`/api/comparisons/${createdSet.id}`, 'PUT',
      { name: 'Revised', codes: ['USA', 'JPN', 'FRA'] });
    assert.deepEqual((await update.json()).comparison.codes, ['USA', 'JPN', 'FRA']);
    assert.equal((await request(`/api/comparisons/${createdSet.id}`, 'PUT',
      { name: 'Bad', codes: ['JPN', 'jpn'] })).status, 400);
    assert.equal((await (await request(`/api/comparisons/${createdSet.id}`)).json()).comparison.name, 'Revised');
    assert.equal((await request(`/api/comparisons/${createdSet.id}`, 'DELETE')).status, 204);
    assert.equal((await request(`/api/comparisons/${createdSet.id}`)).status, 404);
    assert.equal((await request('/api/comparisons/99999', 'PUT', { name: 'Missing', codes: ['JPN', 'FRA'] })).status, 404);
    const remaining = await sql.query('SELECT COUNT(*)::INTEGER AS count FROM "comparison_members" WHERE "setId" = $1', [createdSet.id]);
    assert.equal(remaining.rows[0].count, 0);
  } finally {
    if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    if (prisma) await prisma.$disconnect();
    if (created) await sql.query(`DROP SCHEMA ${quotedSchema} CASCADE`);
    await sql.end();
  }
});
