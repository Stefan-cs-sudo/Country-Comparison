import { Link } from 'react-router';
import {
  Box,
  Chip,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import type { Country } from '../types/country';
import {
  formatArea,
  formatDensity,
  formatList,
  formatNumber,
  formatPopulationCompact,
} from '../utils/formatters';

interface ComparisonTableProps {
  countries: Country[];
  onRemove: (code: string) => void;
}

export function ComparisonTable({ countries, onRemove }: ComparisonTableProps) {
  const maxPop = Math.max(...countries.map((c) => c.population ?? 0), 0);
  const maxArea = Math.max(...countries.map((c) => c.areaKm2 ?? 0), 0);

  function insight(metric: 'population' | 'areaKm2') {
    const available = countries.flatMap((country) => {
      const value = country[metric];
      return value === null ? [] : [{ country, value }];
    }).toSorted((a, b) => a.value - b.value);
    if (available.length < 2) return null;
    const smallest = available[0];
    const largest = available[available.length - 1];
    if (smallest.value === largest.value) {
      return `The available ${metric === 'population' ? 'population' : 'area'} values are equal.`;
    }
    const difference = largest.value - smallest.value;
    return metric === 'population'
      ? `${largest.country.commonName} has ${formatNumber(difference)} more people than ${smallest.country.commonName}.`
      : `${largest.country.commonName} has ${formatArea(difference)} more area than ${smallest.country.commonName}.`;
  }

  return (
    <Box>
    <Paper sx={{ p: 2, mb: 2 }}>
      <Typography variant="h6" component="h2">At a glance</Typography>
      {insight('population') && <Typography>{insight('population')}</Typography>}
      {insight('areaKm2') && <Typography>{insight('areaKm2')}</Typography>}
      <Typography variant="body2" color="text.secondary">
        Bars compare each value with the largest available value among the selected countries.
        Statistics may be from different years.
      </Typography>
    </Paper>
    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
      On a narrow screen, scroll the table horizontally to see all countries.
    </Typography>
    <TableContainer component="section" tabIndex={0} aria-label="Scrollable country comparison"
      sx={{ boxShadow: 2, bgcolor: 'background.paper', borderRadius: 2 }}>
      <Table aria-label="Side-by-side country comparison">
        <TableHead>
          <TableRow>
            <TableCell sx={{ fontWeight: 700, width: 170 }}>Metric</TableCell>
            {countries.map((country) => (
              <TableCell key={country.code} sx={{ minWidth: 200 }}>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    {country.flagUrl && <Box
                      component="img"
                      src={country.flagUrl}
                      alt={country.flagAlt}
                      sx={{ width: 36, height: 24, objectFit: 'contain', borderRadius: 0.5 }}
                    />}
                    <Typography
                      variant="subtitle1"
                      component={Link}
                      to={`/country/${country.code}`}
                      sx={{ color: 'text.primary', textDecoration: 'none', fontWeight: 700 }}
                    >
                      {country.commonName}
                    </Typography>
                  </Stack>
                  <IconButton
                    size="small"
                    aria-label={`Remove ${country.commonName} from comparison`}
                    onClick={() => onRemove(country.code)}
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </Stack>
              </TableCell>
            ))}
          </TableRow>
        </TableHead>

        <TableBody>
          <TableRow>
            <TableCell component="th" scope="row" sx={{ fontWeight: 600 }}>Region</TableCell>
            {countries.map((c) => (
              <TableCell key={c.code}>
                <Chip label={c.region} size="small" sx={{ mr: 1 }} />
                {c.subregion}
              </TableCell>
            ))}
          </TableRow>

          <TableRow>
            <TableCell component="th" scope="row" sx={{ fontWeight: 600 }}>Capital</TableCell>
            {countries.map((c) => (
              <TableCell key={c.code}>{formatList(c.capitals)}</TableCell>
            ))}
          </TableRow>

          <TableRow>
            <TableCell component="th" scope="row" sx={{ fontWeight: 600 }}>Population</TableCell>
            {countries.map((c) => (
              <TableCell key={c.code}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {c.population === null ? 'Not available' :
                    `${formatPopulationCompact(c.population)} (${formatNumber(c.population)})`}
                </Typography>
                {c.population !== null && <LinearProgress
                  aria-hidden="true"
                  variant="determinate"
                  value={maxPop > 0 ? (c.population / maxPop) * 100 : 0}
                  sx={{ mt: 0.5, height: 6, borderRadius: 3 }}
                />}
              </TableCell>
            ))}
          </TableRow>

          <TableRow>
            <TableCell component="th" scope="row" sx={{ fontWeight: 600 }}>Area</TableCell>
            {countries.map((c) => (
              <TableCell key={c.code}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {formatArea(c.areaKm2)}
                </Typography>
                {c.areaKm2 !== null && <LinearProgress
                  aria-hidden="true"
                  color="secondary"
                  variant="determinate"
                  value={maxArea > 0 ? (c.areaKm2 / maxArea) * 100 : 0}
                  sx={{ mt: 0.5, height: 6, borderRadius: 3 }}
                />}
              </TableCell>
            ))}
          </TableRow>

          <TableRow>
            <TableCell component="th" scope="row" sx={{ fontWeight: 600 }}>Density</TableCell>
            {countries.map((c) => (
              <TableCell key={c.code}>{formatDensity(c.densityPerKm2)}</TableCell>
            ))}
          </TableRow>

          <TableRow>
            <TableCell component="th" scope="row" sx={{ fontWeight: 600 }}>Currencies</TableCell>
            {countries.map((c) => (
              <TableCell key={c.code}>{formatList(c.currencies)}</TableCell>
            ))}
          </TableRow>

          <TableRow>
            <TableCell component="th" scope="row" sx={{ fontWeight: 600 }}>Languages</TableCell>
            {countries.map((c) => (
              <TableCell key={c.code}>{formatList(c.languages)}</TableCell>
            ))}
          </TableRow>
        </TableBody>
      </Table>
    </TableContainer>
    </Box>
  );
}