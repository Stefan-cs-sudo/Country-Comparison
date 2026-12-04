import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Alert, Box, Button, Chip, Grid, Stack, Typography } from '@mui/material';
import starterData from '../data/starterCountries.json';
import { CountryCard } from '../components/CountryCard';
import { FilterBar } from '../components/FilterBar';
import { EmptyState, ErrorBanner, LoadingGrid } from '../components/StatusFeedback';
import { useAppState } from '../context/ComparisonContext';

export function ExplorerPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';
  const [region, setRegion] = useState('');
  const [language, setLanguage] = useState('');

  const {
    countries,
    status,
    errorMessage,
    usingFallback,
    retryFetch,
    loadStarterFallback,
    selectedCodes,
    dispatchComparison,
    isShortlisted,
    toggleShortlist,
  } = useAppState();

  function handleQueryChange(nextQuery: string) {
    if (nextQuery) {
      setSearchParams({ q: nextQuery }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  }

  function handleReset() {
    setSearchParams({}, { replace: true });
    setRegion('');
    setLanguage('');
  }

  const regions = Array.from(new Set(countries.map((c) => c.region))).sort();
  const languages = Array.from(new Set(countries.flatMap((c) => c.languages))).sort();

  const normalizedQuery = query.trim().toLowerCase();
  const filteredCountries = countries.filter((country) => {
    const matchesQuery =
      !normalizedQuery ||
      country.commonName.toLowerCase().includes(normalizedQuery) ||
      country.officialName.toLowerCase().includes(normalizedQuery) ||
      country.capitals.some((cap) => cap.toLowerCase().includes(normalizedQuery));
    const matchesRegion = !region || country.region === region;
    const matchesLanguage = !language || country.languages.includes(language);
    return matchesQuery && matchesRegion && matchesLanguage;
  });

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ mb: 3, justifyContent: 'space-between', alignItems: { sm: 'center' } }}
      >
        <Box>
          <Typography variant="h4" component="h1">
            Explore Countries
          </Typography>
          <Typography color="text.secondary">
            Select 2 to 3 countries to compare facts side by side.
          </Typography>
        </Box>

        {selectedCodes.length >= 2 && (
          <Button
            component={Link}
            to={`/compare?codes=${selectedCodes.join(',')}`}
            variant="contained"
            color="secondary"
          >
            Compare Selected ({selectedCodes.length})
          </Button>
        )}
      </Stack>

      <Stack direction="row" spacing={1} useFlexGap sx={{ mb: 2, flexWrap: 'wrap' }}>
        <Typography variant="body2" color="text.secondary" sx={{ alignSelf: 'center' }}>
          Quick presets:
        </Typography>
        {starterData.presets.map((preset) => (
          <Chip
            key={preset.label}
            label={preset.label}
            clickable
            component={Link}
            to={`/compare?codes=${preset.codes.join(',')}`}
            variant="outlined"
          />
        ))}
      </Stack>

      {usingFallback && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Showing bundled starter dataset because the live API was unavailable.
        </Alert>
      )}

      <FilterBar
        query={query}
        region={region}
        language={language}
        regions={regions}
        languages={languages}
        onQueryChange={handleQueryChange}
        onRegionChange={setRegion}
        onLanguageChange={setLanguage}
        onReset={handleReset}
      />

      {status === 'loading' && <LoadingGrid />}

      {status === 'error' && (
        <ErrorBanner
          message={errorMessage ?? 'Failed to load countries.'}
          onRetry={retryFetch}
          onUseFallback={loadStarterFallback}
        />
      )}

      {status === 'success' && filteredCountries.length === 0 && (
        <EmptyState
          title="No matching countries"
          description="Try broadening your search term, region, or language filter."
          actionLabel="Clear Filters"
          onAction={handleReset}
        />
      )}

      {status === 'success' && filteredCountries.length > 0 && (
        <Grid container spacing={3}>
          {filteredCountries.map((country) => (
            <Grid key={country.code} size={{ xs: 12, sm: 6, md: 4 }}>
              <CountryCard
                country={country}
                isSelectedForCompare={selectedCodes.includes(country.code)}
                isShortlisted={isShortlisted(country.code)}
                onToggleCompare={(code) => dispatchComparison({ type: 'TOGGLE', code })}
                onToggleShortlist={toggleShortlist}
              />
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}