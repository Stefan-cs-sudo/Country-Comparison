import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert, Box, Button, CircularProgress } from '@mui/material';
import { useCountries } from '../hooks/useCountries';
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
  dispatchComparison: (action: ComparisonAction) => void;
  shortlist: ShortlistEntry[];
  isShortlisted: (code: string) => boolean;
  toggleShortlist: (code: string) => void;
  updateShortlistNote: (code: string, note: string) => void;
  notice: string | null;
  savedError: string | null;
  comparisonError: string | null;
  retrySaved: () => void;
  retryComparison: () => void;
}

const AppStateContext = createContext<AppState | null>(null);

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, options);
  if (!response.ok) {
    throw new Error(`Server returned HTTP ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const countriesState = useCountries();
  const [comparison, setComparison] = useState(initialComparisonState);
  const [shortlist, setShortlist] = useState<ShortlistEntry[]>([]);
  const comparisonRef = useRef(comparison);
  const shortlistRef = useRef(shortlist);
  const savedQueue = useRef(Promise.resolve());
  const comparisonQueue = useRef(Promise.resolve());
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [savedError, setSavedError] = useState<string | null>(null);
  const [comparisonError, setComparisonError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      request<{ entries: ShortlistEntry[] }>('/api/saved', { signal: controller.signal }),
      request<{ codes: string[] }>('/api/comparisons', { signal: controller.signal }),
    ]).then(([saved, selected]) => {
      if (controller.signal.aborted) return;
      if (!Array.isArray(saved.entries) || !Array.isArray(selected.codes)) {
        throw new Error('Server returned invalid saved data.');
      }
      shortlistRef.current = saved.entries;
      setShortlist(saved.entries);
      const state = comparisonReducer(initialComparisonState, { type: 'SET_ALL', codes: selected.codes });
      comparisonRef.current = state;
      setComparison(state);
      setLoaded(true);
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        setLoadError(error instanceof Error ? error.message : 'Unable to load saved data.');
      }
    });
    return () => controller.abort();
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- retry intentionally repeats the load.
  }, [loadAttempt]);

  const save = useCallback((kind: 'saved' | 'comparisons', payload: object) => {
    const queue = kind === 'saved' ? savedQueue : comparisonQueue;
    const setError = kind === 'saved' ? setSavedError : setComparisonError;
    queue.current = queue.current.then(async () => {
      try {
        await request(`/api/${kind}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        setError(null);
      } catch (error) {
        setError(`${error instanceof Error ? error.message : 'Unable to save changes.'} Changes are not saved.`);
      }
    });
  }, []);

  const dispatchComparison = useCallback((action: ComparisonAction) => {
    const previous = comparisonRef.current;
    const next = comparisonReducer(previous, action);
    comparisonRef.current = next;
    setComparison(next);
    if (next.selectedCodes !== previous.selectedCodes) {
      save('comparisons', { codes: next.selectedCodes });
    }
  }, [save]);

  const isShortlisted = useCallback(
    (code: string) => shortlist.some((entry) => entry.code === code.toUpperCase()),
    [shortlist],
  );
  const toggleShortlist = useCallback((code: string) => {
    const normalizedCode = code.toUpperCase();
    const current = shortlistRef.current;
    const next = current.some((entry) => entry.code === normalizedCode)
      ? current.filter((entry) => entry.code !== normalizedCode)
      : [...current, { code: normalizedCode, note: '', savedAt: new Date().toISOString() }];
    shortlistRef.current = next;
    setShortlist(next);
    save('saved', { entries: next });
  }, [save]);
  const updateShortlistNote = useCallback((code: string, note: string) => {
    const next = shortlistRef.current.map((entry) =>
      entry.code === code.toUpperCase() ? { ...entry, note } : entry,
    );
    shortlistRef.current = next;
    setShortlist(next);
    save('saved', { entries: next });
  }, [save]);

  if (loadError) {
    return <Box sx={{ p: 3 }}><Alert severity="error" action={
      <Button color="inherit" onClick={() => {
        setLoadError(null);
        setLoadAttempt((value) => value + 1);
      }}>Retry</Button>
    }>Unable to load saved countries: {loadError}</Alert></Box>;
  }
  if (!loaded) return <Box sx={{ p: 3 }}><CircularProgress aria-label="Loading saved countries" /></Box>;

  const value: AppState = {
    countries: countriesState.countries,
    status: countriesState.status,
    errorMessage: countriesState.errorMessage,
    usingFallback: countriesState.usingFallback,
    retryFetch: countriesState.retry,
    loadStarterFallback: countriesState.loadStarterFallback,
    selectedCodes: comparison.selectedCodes,
    dispatchComparison,
    shortlist,
    isShortlisted,
    toggleShortlist,
    updateShortlistNote,
    notice: comparison.notice,
    savedError,
    comparisonError,
    retrySaved: () => save('saved', { entries: shortlistRef.current }),
    retryComparison: () => save('comparisons', { codes: comparisonRef.current.selectedCodes }),
  };
  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) throw new Error('useAppState must be used within an AppProvider.');
  return context;
}
