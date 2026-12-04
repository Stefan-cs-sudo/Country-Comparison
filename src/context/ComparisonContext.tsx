import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { useCountries } from '../hooks/useCountries';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { ShortlistEntry } from '../types/country';
import {
  comparisonReducer,
  initialComparisonState,
  type ComparisonAction,
} from './ComparisonReducer';

interface AppState {
  countries: ReturnType<typeof useCountries>['countries'];
  status: ReturnType<typeof useCountries>['status'];
  errorMessage: string | null;
  usingFallback: boolean;
  retryFetch: () => void;
  loadStarterFallback: () => void;
  selectedCodes: string[];
  dispatchComparison: React.Dispatch<ComparisonAction>;
  shortlist: ShortlistEntry[];
  isShortlisted: (code: string) => boolean;
  toggleShortlist: (code: string) => void;
  updateShortlistNote: (code: string, note: string) => void;
  notice: string | null;
}

const AppStateContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const countriesState = useCountries();
  const [storedCodes, setStoredCodes] = useLocalStorage<string[]>(
    'country-comparison:selected-codes',
    [],
  );
  const [storedShortlist, setStoredShortlist] = useLocalStorage<ShortlistEntry[]>(
    'country-comparison:shortlist',
    [],
  );
  const validStoredCodes = Array.isArray(storedCodes)
    ? storedCodes.filter((code): code is string => typeof code === 'string')
    : [];
  const [comparison, dispatchComparison] = useReducer(
    comparisonReducer,
    validStoredCodes,
    (codes) => comparisonReducer(initialComparisonState, { type: 'SET_ALL', codes }),
  );

  useEffect(() => {
    setStoredCodes(comparison.selectedCodes);
  }, [comparison.selectedCodes, setStoredCodes]);

  const isShortlisted = useCallback(
    (code: string) => storedShortlist.some((entry) => entry.code === code.toUpperCase()),
    [storedShortlist],
  );

  const toggleShortlist = useCallback(
    (code: string) => {
      const normalizedCode = code.toUpperCase();
      setStoredShortlist((current) =>
        current.some((entry) => entry.code === normalizedCode)
          ? current.filter((entry) => entry.code !== normalizedCode)
          : [...current, { code: normalizedCode, note: '', savedAt: new Date().toISOString() }],
      );
    },
    [setStoredShortlist],
  );

  const updateShortlistNote = useCallback(
    (code: string, note: string) => {
      const normalizedCode = code.toUpperCase();
      setStoredShortlist((current) =>
        current.map((entry) => (entry.code === normalizedCode ? { ...entry, note } : entry)),
      );
    },
    [setStoredShortlist],
  );

  const value = useMemo<AppState>(
    () => ({
      countries: countriesState.countries,
      status: countriesState.status,
      errorMessage: countriesState.errorMessage,
      usingFallback: countriesState.usingFallback,
      retryFetch: countriesState.retry,
      loadStarterFallback: countriesState.loadStarterFallback,
      selectedCodes: comparison.selectedCodes,
      dispatchComparison,
      shortlist: storedShortlist,
      isShortlisted,
      toggleShortlist,
      updateShortlistNote,
      notice: comparison.notice,
    }),
    [
      countriesState,
      comparison,
      storedShortlist,
      isShortlisted,
      toggleShortlist,
      updateShortlistNote,
    ],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error('useAppState must be used within an AppProvider.');
  }
  return context;
}