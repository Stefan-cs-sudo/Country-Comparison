import { useEffect, useState } from 'react';
import starterData from '../data/starterCountries.json';
import type { Country, RawCountry } from '../types/country';
import { normalizeCountry } from '../utils/normalizeCountry';

const API_FIELDS = [
  'cca3',
  'name',
  'flags',
  'capital',
  'region',
  'subregion',
  'population',
  'area',
  'currencies',
  'languages',
].join(',');

const ENDPOINT = `https://restcountries.com/v3.1/all?fields=${API_FIELDS}`;

interface CountriesState {
  countries: Country[];
  status: 'loading' | 'success' | 'error';
  errorMessage: string | null;
  usingFallback: boolean;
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
        const response = await fetch(ENDPOINT, { signal: controller.signal });
        if (!response.ok) {
          throw new Error(`REST Countries returned HTTP ${response.status}`);
        }
        const raw: RawCountry[] = await response.json();
        const normalized = raw
          .map(normalizeCountry)
          .sort((a, b) => a.commonName.localeCompare(b.commonName));
        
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
  }, [reloadCount]);

  function retry() {
    setReloadCount((count) => count + 1);
  }

  function loadStarterFallback() {
    const normalized = (starterData.fallbackCountries as RawCountry[])
      .map(normalizeCountry)
      .sort((a, b) => a.commonName.localeCompare(b.commonName));

    setState({
      countries: normalized,
      status: 'success',
      errorMessage: null,
      usingFallback: true,
    });
  }

  return { ...state, retry, loadStarterFallback };
}