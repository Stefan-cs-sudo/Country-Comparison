import { useEffect, useState } from 'react';
import starterData from '../data/starterCountries.json';
import type { Country, RawCountry, RestCountriesV5Record } from '../types/country';
import { normalizeCountry, normalizeV5Country } from '../utils/normalizeCountry';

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
const API_PAGE_SIZE = 100;

interface CountriesState {
  countries: Country[];
  status: 'loading' | 'success' | 'error';
  errorMessage: string | null;
  usingFallback: boolean;
}

interface CountriesApiResponse {
  data?: {
    objects?: RestCountriesV5Record[];
    meta?: {
      count?: number;
      offset?: number;
      more?: boolean;
    };
  };
  error?: string;
  errors?: Array<{ message?: string }>;
}

async function loadCountries(signal: AbortSignal): Promise<Country[]> {
  const countries: Country[] = [];
  let offset = 0;

  while (true) {
    const query = new URLSearchParams({
      limit: String(API_PAGE_SIZE),
      offset: String(offset),
      response_fields: API_FIELDS,
    });
    const response = await fetch(`/api/countries?${query}`, { signal });
    if (!response.ok) {
      const body = (await response.json()) as CountriesApiResponse;
      const message = body.error ?? body.errors?.[0]?.message;
      throw new Error(message || `REST Countries returned HTTP ${response.status}`);
    }

    const payload = (await response.json()) as CountriesApiResponse;
    const objects = payload.data?.objects;
    const meta = payload.data?.meta;
    if (!Array.isArray(objects) || !meta || typeof meta.more !== 'boolean') {
      throw new Error('REST Countries returned an invalid v5 response.');
    }

    const normalized = objects.flatMap((object) => {
      const country = normalizeV5Country(object);
      if (!country) {
        console.warn(
          `Skipping REST Countries record without an alpha-2 or alpha-3 code: ${object.names?.common ?? 'Unknown country'}`,
        );
        return [];
      }
      return [country];
    });
    countries.push(...normalized);
    if (!meta.more) {
      break;
    }
    if (
      typeof meta.count !== 'number' ||
      !Number.isInteger(meta.count) ||
      meta.count <= 0 ||
      typeof meta.offset !== 'number' ||
      !Number.isInteger(meta.offset) ||
      meta.offset < 0
    ) {
      throw new Error('REST Countries returned invalid pagination metadata.');
    }
    const nextOffset = meta.offset + meta.count;
    if (nextOffset <= offset) {
      throw new Error('REST Countries returned pagination metadata that does not advance.');
    }
    offset = nextOffset;
  }

  return countries.toSorted((a, b) => a.commonName.localeCompare(b.commonName));
}

export function useCountries() {
  const [reloadCount, setReloadCount] = useState(0);
  const [state, setState] = useState<CountriesState>({
    countries: [],
    status: 'loading',
    errorMessage: null,
    usingFallback: false,
  });

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setState((prev) => ({ ...prev, status: 'loading', errorMessage: null }));
      try {
        const normalized = await loadCountries(controller.signal);

        setState({
          countries: normalized,
          status: 'success',
          errorMessage: null,
          usingFallback: false,
        });
      } catch (err) {
        if (controller.signal.aborted) return;
        const message = err instanceof Error ? err.message : 'Unable to reach REST Countries API.';
        setState({
          countries: [],
          status: 'error',
          errorMessage: message,
          usingFallback: false,
        });
      }
    }

    void load();
    return () => controller.abort();
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- retry count intentionally retriggers this request.
  }, [reloadCount]);

  function retry() {
    setReloadCount((count) => count + 1);
  }

  function loadStarterFallback() {
    const normalized = (starterData.fallbackCountries as RawCountry[])
      .map(normalizeCountry)
      .toSorted((a, b) => a.commonName.localeCompare(b.commonName));

    setState({
      countries: normalized,
      status: 'success',
      errorMessage: null,
      usingFallback: true,
    });
  }

  return { ...state, retry, loadStarterFallback };
}