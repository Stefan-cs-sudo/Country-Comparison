import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  Alert,
  Box,
  Button,
  FormControl,
  FormHelperText,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Typography,
} from '@mui/material';
import { ComparisonTable } from '../components/ComparisonTable';
import { CountryDataSource } from '../components/CountryDataSource';
import { SavedComparisons } from '../components/SavedComparisons';
import { EmptyState, ErrorBanner, LoadingGrid } from '../components/StatusFeedback';
import { useAppState } from '../context/ComparisonContext';
import { MAX_COMPARE } from '../context/ComparisonReducer';

export function ComparePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { countries, status, errorMessage, retryFetch, loadStarterFallback, usingFallback, lastRefreshedAt,
    selectedCodes, dispatchComparison } = useAppState();
  const [candidateCode, setCandidateCode] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Hydrate reducer state from URL ?codes=SEN,JPN on direct navigation
  const urlCodesParam = searchParams.get('codes') ?? '';
  useEffect(() => {
    if (!urlCodesParam) return;
    const parsed = urlCodesParam
      .split(',')
      .map((c) => c.trim().toUpperCase())
      .filter((code) => /^[A-Z]{2,3}$/.test(code));
    if (parsed.length > 0 && parsed.join(',') !== selectedCodes.join(',')) {
      dispatchComparison({ type: 'SET_ALL', codes: parsed });
    }
  }, [urlCodesParam]);

  function syncUrl(nextCodes: string[]) {
    setSearchParams(nextCodes.length > 0 ? { codes: nextCodes.join(',') } : {}, { replace: true });
  }

  function handleAddCountry(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!candidateCode) {
      setFormError('Select a country before adding.');
      return;
    }
    if (selectedCodes.includes(candidateCode)) {
      setFormError('That country is already in the comparison.');
      return;
    }
    if (selectedCodes.length >= MAX_COMPARE) {
      setFormError(`You can compare at most ${MAX_COMPARE} countries.`);
      return;
    }
    const next = [...selectedCodes, candidateCode];
    dispatchComparison({ type: 'ADD', code: candidateCode });
    syncUrl(next);
    setCandidateCode('');
    setFormError(null);
  }

  function handleRemove(code: string) {
    const next = selectedCodes.filter((c) => c !== code);
    dispatchComparison({ type: 'REMOVE', code });
    syncUrl(next);
  }

  function handleClear() {
    dispatchComparison({ type: 'CLEAR' });
    syncUrl([]);
  }

  if (status === 'loading') return <LoadingGrid />;
  if (status === 'error') return <ErrorBanner message={errorMessage ?? 'Failed to load countries.'}
    onRetry={retryFetch} onUseFallback={loadStarterFallback} />;

  const comparedCountries = selectedCodes
    .map((code) => countries.find((c) => c.code === code))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ mb: 3, justifyContent: 'space-between', alignItems: { sm: 'center' } }}
      >
        <Box>
          <Typography variant="h4" component="h1">
            Compare Countries
          </Typography>
          <Typography color="text.secondary">
            Place 2 or 3 countries side by side ({comparedCountries.length}/{MAX_COMPARE} selected).
          </Typography>
        </Box>
        {comparedCountries.length > 0 && (
          <Button variant="outlined" color="inherit" onClick={handleClear}>
            Clear All
          </Button>
        )}
      </Stack>

      {status === 'success' && <CountryDataSource usingFallback={usingFallback} lastRefreshedAt={lastRefreshedAt} />}

      <Paper component="form" onSubmit={handleAddCountry} sx={{ p: 2, mb: 3 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ alignItems: 'flex-start' }}
        >
          <FormControl fullWidth size="small" error={Boolean(formError)}>
            <InputLabel id="add-compare-label">Add a country to compare</InputLabel>
            <Select
              labelId="add-compare-label"
              label="Add a country to compare"
              value={candidateCode}
              onChange={(e) => {
                setCandidateCode(e.target.value);
                setFormError(null);
              }}
            >
              {countries.map((c) => (
                <MenuItem key={c.code} value={c.code} disabled={selectedCodes.includes(c.code)}>
                  {c.commonName} ({c.code})
                </MenuItem>
              ))}
            </Select>
            {formError && <FormHelperText>{formError}</FormHelperText>}
          </FormControl>

          <Button type="submit" variant="contained" disabled={selectedCodes.length >= MAX_COMPARE}>
            Add
          </Button>
        </Stack>
      </Paper>

      {comparedCountries.length === 0 && (
        <EmptyState
          title="No countries selected yet"
          description="Pick two or three countries from the dropdown above or from the Explorer."
          actionLabel="Browse Explorer"
          onAction={() => navigate('/')}
        />
      )}

      {comparedCountries.length === 1 && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Add one more country to start a side-by-side comparison.
        </Alert>
      )}

      {comparedCountries.length > 0 && (
        <ComparisonTable countries={comparedCountries} onRemove={handleRemove} />
      )}
      <Box sx={{ mt: 3 }}>
        <SavedComparisons selectedCodes={selectedCodes} onOpen={(codes) => {
          dispatchComparison({ type: 'SET_ALL', codes });
          syncUrl(codes);
        }} />
      </Box>
    </Box>
  );
}