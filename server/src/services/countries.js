const API_FIELDS = [
  'names.common', 'names.official', 'codes.alpha_2', 'codes.alpha_3',
  'flag.url_svg', 'flag.url_png', 'flag.description', 'capitals.name',
  'region', 'subregion', 'area.kilometers', 'currencies.code',
  'currencies.name', 'currencies.symbol', 'languages.iso639_3',
  'languages.name', 'population',
].join(',');

export function normalizeCountry(raw) {
  const code = raw.codes?.alpha_3?.trim() || raw.codes?.alpha_2?.trim();
  if (!code) return null;
  const commonName = raw.names?.common?.trim() || 'Unknown country';
  const population = Number.isFinite(raw.population) && raw.population >= 0 ? raw.population : null;
  const areaKm2 = Number.isFinite(raw.area?.kilometers) && raw.area.kilometers >= 0
    ? raw.area.kilometers : null;
  return {
    code: code.toUpperCase(),
    commonName,
    officialName: raw.names?.official?.trim() || commonName,
    flagUrl: raw.flag?.url_svg || raw.flag?.url_png || '',
    flagAlt: raw.flag?.description?.trim() || `Flag of ${commonName}`,
    capitals: (raw.capitals ?? []).map(({ name }) => name).filter(Boolean),
    region: raw.region?.trim() || 'Other',
    subregion: raw.subregion?.trim() || 'N/A',
    population,
    areaKm2,
    densityPerKm2: population !== null && areaKm2 !== null && areaKm2 > 0 ? population / areaKm2 : null,
    currencies: (raw.currencies ?? []).filter(({ code: currencyCode }) => currencyCode)
      .map(({ code: currencyCode, name, symbol }) => symbol
        ? `${name ?? currencyCode} (${symbol})` : name ?? currencyCode),
    languages: (raw.languages ?? []).map(({ name }) => name).filter(Boolean),
  };
}

export async function fetchCountries(limit, offset, fetchImpl = fetch) {
  const key = process.env.REST_COUNTRIES_API_KEY;
  if (!key) {
    const error = new Error('REST_COUNTRIES_API_KEY is not configured.');
    error.status = 503;
    throw error;
  }
  const url = new URL('https://api.restcountries.com/countries/v5');
  url.searchParams.set('limit', String(limit));
  url.searchParams.set('offset', String(offset));
  url.searchParams.set('response_fields', API_FIELDS);
  let upstream;
  let body;
  try {
    upstream = await fetchImpl(url, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(15000),
    });
    body = await upstream.json();
  } catch (cause) {
    const error = new Error('Unable to reach REST Countries API.', { cause });
    error.status = 502;
    throw error;
  }
  if (!upstream.ok) {
    const error = new Error(`REST Countries returned HTTP ${upstream.status}.`);
    error.status = 502;
    throw error;
  }
  if (!Array.isArray(body?.data?.objects) || typeof body.data.meta?.more !== 'boolean') {
    const error = new Error('REST Countries returned an invalid response.');
    error.status = 502;
    throw error;
  }
  const objects = [];
  for (const record of body.data.objects) {
    const country = normalizeCountry(record);
    if (!country) {
      console.warn('Skipping record without country code:', record.names?.common ?? 'Unknown country');
    }
    objects.push(country);
  }

  return {
    data: {
      objects,
      meta: body.data.meta,
    },
  };
}
