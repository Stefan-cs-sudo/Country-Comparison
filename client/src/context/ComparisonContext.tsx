import { createContext, useCallback, useContext, useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { Alert, Box, Button, CircularProgress } from '@mui/material';
import { useCountries } from '../hooks/useCountries';
import type { ShortlistEntry } from '../types/country';
import { comparisonReducer, initialComparisonState, type ComparisonAction } from './ComparisonReducer';

interface AppState {
  countries: ReturnType<typeof useCountries>['countries'];
  status: ReturnType<typeof useCountries>['status'];
  errorMessage: string | null;
  usingFallback: boolean;
  lastRefreshedAt: string | null;
  retryFetch: () => void;
  loadStarterFallback: () => void;
  selectedCodes: string[];
  dispatchComparison: (action: ComparisonAction) => void;
  shortlist: ShortlistEntry[];
  isShortlisted: (code: string) => boolean;
  toggleShortlist: (code: string) => void;
  updateShortlistNote: (code: string, note: string) => void;
  noteSaveStatus: Record<string, { id: number; note: string; status: 'saving' | 'saved' | 'error' }>;
  notice: string | null;
  savedError: string | null;
  retrySaved: () => void;
}

const AppStateContext = createContext<AppState | null>(null);

type SavedOperation = {
  path: string;
  method: 'PUT' | 'PATCH' | 'DELETE';
  note?: string;
  noteSave?: { code: string; id: number };
};

export function AppProvider({ children }: { children: ReactNode }) {
  const countriesState = useCountries();
  const [comparison, dispatchComparison] = useReducer(comparisonReducer, initialComparisonState, (state) => {
    try {
      const saved = window.sessionStorage.getItem('country-comparison:session-codes');
      if (!saved) return state;
      const codes: unknown = JSON.parse(saved);
      if (!Array.isArray(codes) || !codes.every((code) => typeof code === 'string' && /^[A-Z]{2,3}$/.test(code))) {
        console.warn('Invalid session comparison ignored.');
        return state;
      }
      return comparisonReducer(state, { type: 'SET_ALL', codes });
    } catch (error) {
      console.warn('Unable to load session comparison.', error);
      return state;
    }
  });
  const [shortlist, setShortlist] = useState<ShortlistEntry[]>([]);
  const shortlistRef = useRef(shortlist);
  const queue = useRef<SavedOperation[]>([]);
  const running = useRef(false);
  const paused = useRef(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [savedError, setSavedError] = useState<string | null>(null);
  const [noteSaveStatus, setNoteSaveStatus] = useState<AppState['noteSaveStatus']>({});
  const nextNoteSaveId = useRef(0);

  useEffect(() => {
    try {
      window.sessionStorage.setItem('country-comparison:session-codes', JSON.stringify(comparison.selectedCodes));
    } catch (error) {
      console.warn('Unable to save session comparison.', error);
    }
  }, [comparison.selectedCodes]);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/saved', { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error(`Server returned HTTP ${response.status}`);
      const saved: { entries: ShortlistEntry[] } = await response.json();
      if (!Array.isArray(saved.entries)) throw new Error('Server returned invalid saved data.');
      if (controller.signal.aborted) return;
      shortlistRef.current = saved.entries;
      setShortlist(saved.entries);
      setLoaded(true);
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        setLoadError(error instanceof Error ? error.message : 'Unable to load saved data.');
      }
    });
    return () => controller.abort();
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- retry intentionally repeats the load.
  }, [loadAttempt]);

  const drain = useCallback(async () => {
    if (running.current || paused.current) return;
    running.current = true;
    try {
      while (queue.current.length) {
        const operation = queue.current[0];
        if (operation.noteSave) {
          const { code, id } = operation.noteSave;
          setNoteSaveStatus((prev) => prev[code]?.id === id
            ? { ...prev, [code]: { ...prev[code], status: 'saving' } } : prev);
        }
        const response = await fetch(operation.path, {
          method: operation.method,
          ...(operation.note === undefined ? {} : {
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ note: operation.note }),
          }),
        });
        if (!response.ok && !(operation.method === 'DELETE' && response.status === 404)) {
          throw new Error(`Server returned HTTP ${response.status}`);
        }
        if (operation.noteSave) {
          const { code, id } = operation.noteSave;
          setNoteSaveStatus((prev) => prev[code]?.id === id
            ? { ...prev, [code]: { ...prev[code], status: 'saved' } } : prev);
        }
        queue.current.shift();
      }
      setSavedError(null);
    } catch (error) {
      const pendingNotes = queue.current.flatMap((operation) => operation.noteSave ? [operation.noteSave] : []);
      setNoteSaveStatus((prev) => {
        const next = { ...prev };
        for (const { code, id } of pendingNotes) {
          if (next[code]?.id === id) next[code] = { ...next[code], status: 'error' };
        }
        return next;
      });
      paused.current = true;
      setSavedError(`${error instanceof Error ? error.message : 'Unable to save changes.'} Changes are not saved.`);
    } finally {
      running.current = false;
    }
  }, []);

  const enqueue = useCallback((operation: SavedOperation) => {
    queue.current.push(operation);
    if (paused.current && operation.noteSave) {
      const { code, id } = operation.noteSave;
      setNoteSaveStatus((prev) => prev[code]?.id === id
        ? { ...prev, [code]: { ...prev[code], status: 'error' } } : prev);
    }
    void drain();
  }, [drain]);

  const isShortlisted = useCallback(
    (code: string) => shortlist.some((entry) => entry.code === code.toUpperCase()), [shortlist],
  );
  const toggleShortlist = useCallback((code: string) => {
    const normalized = code.toUpperCase();
    setNoteSaveStatus((prev) => {
      const next = { ...prev };
      delete next[normalized];
      return next;
    });
    const current = shortlistRef.current;
    const exists = current.some((entry) => entry.code === normalized);
    const next = exists
      ? current.filter((entry) => entry.code !== normalized)
      : [...current, { code: normalized, note: '', savedAt: new Date().toISOString() }];
    shortlistRef.current = next;
    setShortlist(next);
    enqueue({ path: `/api/saved/${encodeURIComponent(normalized)}`,
      method: exists ? 'DELETE' : 'PUT', ...(exists ? {} : { note: '' }) });
  }, [enqueue]);
  const updateShortlistNote = useCallback((code: string, note: string) => {
    const normalized = code.toUpperCase();
    const id = ++nextNoteSaveId.current;
    const next = shortlistRef.current.map((entry) => entry.code === normalized ? { ...entry, note } : entry);
    shortlistRef.current = next;
    setShortlist(next);
    setNoteSaveStatus((prev) => ({ ...prev, [normalized]: { id, note, status: 'saving' } }));
    enqueue({ path: `/api/saved/${encodeURIComponent(normalized)}`, method: 'PATCH', note,
      noteSave: { code: normalized, id } });
  }, [enqueue]);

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
    ...countriesState,
    retryFetch: countriesState.retry,
    selectedCodes: comparison.selectedCodes,
    dispatchComparison,
    shortlist,
    isShortlisted,
    toggleShortlist,
    updateShortlistNote,
    noteSaveStatus,
    notice: comparison.notice,
    savedError,
    retrySaved: () => { paused.current = false; void drain(); },
  };
  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) throw new Error('useAppState must be used within an AppProvider.');
  return context;
}
