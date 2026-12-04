import {
  Button,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  TextField,
} from '@mui/material';

interface FilterBarProps {
  query: string;
  region: string;
  language: string;
  regions: string[];
  languages: string[];
  onQueryChange: (value: string) => void;
  onRegionChange: (value: string) => void;
  onLanguageChange: (value: string) => void;
  onReset: () => void;
}

export function FilterBar({
  query,
  region,
  language,
  regions,
  languages,
  onQueryChange,
  onRegionChange,
  onLanguageChange,
  onReset,
}: FilterBarProps) {
  const hasFilters = Boolean(query || region || language);

  return (
    <Paper sx={{ p: 2, mb: 3 }} elevation={1}>
      <Grid container spacing={2} sx={{ alignItems: 'center' }}>
        <Grid size={{ xs: 12, md: 5 }}>
          <TextField
            fullWidth
            size="small"
            label="Search by country or capital"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="e.g. Senegal, Tokyo..."
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <FormControl fullWidth size="small">
            <InputLabel id="region-filter-label">Region</InputLabel>
            <Select
              labelId="region-filter-label"
              label="Region"
              value={region}
              onChange={(e) => onRegionChange(e.target.value)}
            >
              <MenuItem value="">All regions</MenuItem>
              {regions.map((item) => (
                <MenuItem key={item} value={item}>
                  {item}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <FormControl fullWidth size="small">
            <InputLabel id="language-filter-label">Language</InputLabel>
            <Select
              labelId="language-filter-label"
              label="Language"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value)}
            >
              <MenuItem value="">All languages</MenuItem>
              {languages.map((item) => (
                <MenuItem key={item} value={item}>
                  {item}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>

        <Grid size={{ xs: 12, md: 1 }}>
          <Button fullWidth variant="outlined" disabled={!hasFilters} onClick={onReset}>
            Reset
          </Button>
        </Grid>
      </Grid>
    </Paper>
  );
}