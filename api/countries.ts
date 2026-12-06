const API_FIELDS = [
  'names.common',
  'names.official',
  'codes.alpha_2',
  'codes.alpha_3',
  'flag.url_svg',
  'flag.url_png',
  'flag.description',
  'capitals.name',
  'region',
  'subregion',
  'area.kilometers',
  'currencies.code',
  'currencies.name',
  'currencies.symbol',
  'languages.iso639_3',
  'languages.name',
  'population',
].join(',');

interface ApiRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  setHeader(name: string, value: string): void;
  status(code: number): ApiResponse;
  json(body: unknown): void;
}

function readIntegerQuery(
  value: string | string[] | undefined,
  fallback: number,
  minimum: number,
  maximum: number,
): number | null {
  if (value === undefined) {
    return fallback;
  }
  if (typeof value !== 'string' || value.trim() === '') {
    return null;
  }

  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= minimum && parsed <= maximum ? parsed : null;
}

export default async function handler(request: ApiRequest, response: ApiResponse) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).json({ error: 'Method not allowed.' });
  }

  const apiKey = process.env.REST_COUNTRIES_API_KEY;
  if (!apiKey) {
    return response.status(503).json({
      error: 'REST_COUNTRIES_API_KEY is not configured for this deployment.',
    });
  }

  const limit = readIntegerQuery(request.query?.limit, 100, 1, 100);
  const offset = readIntegerQuery(request.query?.offset, 0, 0, Number.MAX_SAFE_INTEGER);
  if (limit === null || offset === null) {
    return response.status(400).json({ error: 'Invalid country pagination parameters.' });
  }

  const url = new URL('https://api.restcountries.com/countries/v5');
  url.searchParams.set('limit', String(limit));
  url.searchParams.set('offset', String(offset));
  url.searchParams.set('response_fields', API_FIELDS);

  try {
    const upstream = await fetch(url, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    const body: unknown = await upstream.json();
    response.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    return response.status(upstream.status).json(body);
  } catch (error) {
    console.error('REST Countries v5 proxy request failed:', error);
    return response.status(502).json({ error: 'Unable to reach REST Countries API.' });
  }
}
