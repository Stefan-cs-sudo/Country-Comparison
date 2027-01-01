import { Link, useNavigate, useParams } from 'react-router';
import {
  Box,
  Breadcrumbs,
  Button,
  Chip,
  Grid,
  Link as MuiLink,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { EmptyState, ErrorBanner, LoadingGrid } from '../components/StatusFeedback';
import { useAppState } from '../context/ComparisonContext';
import { formatArea, formatDensity, formatList, formatNumber } from '../utils/formatters';

export function CountryDetailPage() {
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const { countries, status, errorMessage, retryFetch, loadStarterFallback,
    selectedCodes, dispatchComparison, isShortlisted, toggleShortlist } = useAppState();

  if (status === 'loading') return <LoadingGrid />;
  if (status === 'error') return <ErrorBanner message={errorMessage ?? 'Failed to load countries.'}
    onRetry={retryFetch} onUseFallback={loadStarterFallback} />;

  const country = countries.find((c) => c.code === code.toUpperCase());

  if (!country) {
    return (
      <EmptyState
        title={`Country "${code}" not found`}
        description="Check the 3-letter ISO country code or return to the Explorer."
        actionLabel="Back to Explorer"
        onAction={() => navigate('/')}
      />
    );
  }

  const comparing = selectedCodes.includes(country.code);
  const saved = isShortlisted(country.code);

  return (
    <Box>
      <Breadcrumbs aria-label="Breadcrumb" sx={{ mb: 2 }}>
        <MuiLink component={Link} to="/" underline="hover" color="inherit">
          Explorer
        </MuiLink>
        <Typography color="text.primary">{country.commonName}</Typography>
      </Breadcrumbs>

      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)} sx={{ mb: 2 }}>
        Back
      </Button>

      <Paper sx={{ p: { xs: 2, md: 4 } }}>
        <Grid container spacing={4} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, md: 5 }}>
            {country.flagUrl && <Box
              component="img"
              src={country.flagUrl}
              alt={country.flagAlt}
              sx={{ width: '100%', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}
            />}
          </Grid>

          <Grid size={{ xs: 12, md: 7 }}>
            <Chip label={`${country.region} • ${country.subregion}`} sx={{ mb: 1 }} />
            <Typography variant="h4" component="h1" gutterBottom>
              {country.commonName}
            </Typography>
            <Typography variant="subtitle1" color="text.secondary" gutterBottom>
              Official name: {country.officialName}
            </Typography>

            <Stack spacing={1} sx={{ my: 2 }}>
              <Typography>
                <strong>Capital:</strong> {formatList(country.capitals)}
              </Typography>
              <Typography>
                <strong>Population:</strong> {formatNumber(country.population)}
              </Typography>
              <Typography>
                <strong>Area:</strong> {formatArea(country.areaKm2)}
              </Typography>
              <Typography>
                <strong>Density:</strong> {formatDensity(country.densityPerKm2)}
              </Typography>
              <Typography>
                <strong>Currencies:</strong> {formatList(country.currencies)}
              </Typography>
              <Typography>
                <strong>Languages:</strong> {formatList(country.languages)}
              </Typography>
            </Stack>

            <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: 'wrap' }}>
              <Button
                variant={comparing ? 'contained' : 'outlined'}
                onClick={() => dispatchComparison({ type: 'TOGGLE', code: country.code })}
              >
                {comparing ? 'In Comparison' : 'Add to Compare'}
              </Button>
              <Button
                variant={saved ? 'contained' : 'outlined'}
                color="secondary"
                onClick={() => toggleShortlist(country.code)}
              >
                {saved ? 'Saved in Shortlist' : 'Save to Shortlist'}
              </Button>
            </Stack>
          </Grid>
        </Grid>
      </Paper>
    </Box>
  );
}