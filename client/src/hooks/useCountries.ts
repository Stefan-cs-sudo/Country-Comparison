import { useEffect, useState } from 'react';
import starterData from '../data/starterCountries.json';
import type { Country, RawCountry } from '../types/country';
import { normalizeCountry } from '../utils/normalizeCountry';
const API_PAGE_SIZE = 100;

interface CountriesState {
  countries: Country[];
  status: 'loading' | 'success' | 'error';
  errorMessage: string | null;
  usingFallback: boolean;
  lastRefreshedAt: string | null;
}

interface CountriesApiResponse {
  data?: {
    objects?: Country[];
    meta?: {
      count?: number;
      offset?: number;
      more?: boolean;
      lastRefreshedAt?: string | null;
    };
  };
  error?: string;
  errors?: Array<{ message?: string }>;
}

async function loadCountries(signal: AbortSignal): Promise<{ countries: Country[]; lastRefreshedAt: string | null }> {
  const countries: Country[] = [];
  let offset = 0;
  let lastRefreshedAt: string | null = null;

  while (true) {
    const query = new URLSearchParams({
      limit: String(API_PAGE_SIZE),
      offset: String(offset),
    });
    const response = await fetch(`/api/countries?${query}`, { signal });
    if (!response.ok) {
      const body = (await response.json()) as CountriesApiResponse;
      const message = body.error ?? body.errors?.[0]?.message;
      throw new Error(message || `Country service returned HTTP ${response.status}`);
    }

    const payload = (await response.json()) as CountriesApiResponse;
    const objects = payload.data?.objects;
    const meta = payload.data?.meta;
    if (!Array.isArray(objects) || !meta || typeof meta.more !== 'boolean') {
      throw new Error('Country service returned an invalid response.');
    }
    if (offset === 0 && typeof meta.lastRefreshedAt === 'string' &&
        !Number.isNaN(Date.parse(meta.lastRefreshedAt))) {
      lastRefreshedAt = meta.lastRefreshedAt;
    }

    countries.push(...objects);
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
      throw new Error('Country service returned invalid pagination metadata.');
    }
    const nextOffset = meta.offset + meta.count;
    if (nextOffset <= offset) {
      throw new Error('Country service returned pagination metadata that does not advance.');
    }
    offset = nextOffset;
  }

  return { countries: countries.toSorted((a, b) => a.commonName.localeCompare(b.commonName)), lastRefreshedAt };
}

export function useCountries() {
  const [reloadCount, setReloadCount] = useState(0);
  const [state, setState] = useState<CountriesState>({
    countries: [],
    status: 'loading',
    errorMessage: null,
    usingFallback: false,
    lastRefreshedAt: null,
  });

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setState((prev) => ({ ...prev, status: 'loading', errorMessage: null }));
      try {
        const result = await loadCountries(controller.signal);

        setState({
          countries: result.countries,
          status: 'success',
          errorMessage: null,
          usingFallback: false,
          lastRefreshedAt: result.lastRefreshedAt,
        });
      } catch (err) {
        if (controller.signal.aborted) return;
        const message = err instanceof Error ? err.message : 'Unable to reach the country service.';
        setState({
          countries: [],
          status: 'error',
          errorMessage: message,
          usingFallback: false,
          lastRefreshedAt: null,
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
      lastRefreshedAt: null,
    });
  }

  return { ...state, retry, loadStarterFallback };
}