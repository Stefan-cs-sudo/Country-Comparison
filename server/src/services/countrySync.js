import { fetchCountries } from './countries.js';

const REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000;
const RETRY_INTERVAL_MS = 5 * 60 * 1000;

export async function syncCountries(prisma, loadCountries = fetchCountries) {
  const countries = [];
  const codes = new Set();
  let offset = 0;
  let fetchedCount = 0;
  let total;

  for (;;) {
    const { data } = await loadCountries(100, offset);
    const { objects, meta } = data;
    if (!Array.isArray(objects) || !meta ||
        !Number.isSafeInteger(meta.count) || meta.count !== objects.length ||
        !Number.isSafeInteger(meta.offset) || meta.offset !== offset ||
        typeof meta.more !== 'boolean' ||
        (meta.total !== undefined && (!Number.isSafeInteger(meta.total) || meta.total < 0 ||
          (total !== undefined && total !== meta.total)))) {
      throw new Error('REST Countries returned invalid pagination metadata.');
    }
    if (meta.total !== undefined) total = meta.total;
    fetchedCount += meta.count;
    if (!Number.isSafeInteger(fetchedCount)) {
      throw new Error('REST Countries returned invalid pagination metadata.');
    }
    for (const country of objects) {
      if (country === null) continue;
      if (!country.code || codes.has(country.code)) {
        throw new Error('REST Countries returned a missing or duplicate country code.');
      }
      codes.add(country.code);
      countries.push(country);
    }
    if (!meta.more) break;
    if (meta.count === 0 || !Number.isSafeInteger(offset + meta.count)) {
      throw new Error('REST Countries returned pagination metadata that does not advance.');
    }
    offset += meta.count;
  }

  if (countries.length === 0) {
    throw new Error('REST Countries returned an empty country catalogue.');
  }
  if (total !== undefined && fetchedCount !== total) {
    throw new Error('REST Countries returned an incomplete country catalogue.');
  }

  const lastRefreshedAt = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.country.deleteMany();
    await tx.country.createMany({ data: countries.map((country) => ({ ...country, lastRefreshedAt })) });
  });
  return countries.length;
}

export function scheduleCountrySync(prisma) {
  async function refresh() {
    let delay = REFRESH_INTERVAL_MS;
    try {
      const count = await syncCountries(prisma);
      console.log(`Refreshed ${count} countries in the database.`);
    } catch (error) {
      delay = RETRY_INTERVAL_MS;
      console.error('Country refresh failed; previously saved country data was retained. Retrying in five minutes.', error);
    } finally {
      setTimeout(refresh, delay);
    }
  }
  return refresh();
}
