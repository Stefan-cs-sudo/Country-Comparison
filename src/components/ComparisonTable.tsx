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
  const maxPop = Math.max(...countries.map((c) => c.population), 1);
  const maxArea = Math.max(...countries.map((c) => c.areaKm2), 1);

  return (
    <TableContainer component={Paper} elevation={2}>
      <Table aria-label="Side-by-side country comparison">
        <TableHead>
          <TableRow>
            <TableCell sx={{ fontWeight: 700, width: 170 }}>Metric</TableCell>
            {countries.map((country) => (
              <TableCell key={country.code} sx={{ minWidth: 200 }}>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Box
                      component="img"
                      src={country.flagUrl}
                      alt={country.flagAlt}
                      sx={{ width: 36, height: 24, objectFit: 'cover', borderRadius: 0.5 }}
                    />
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
            <TableCell sx={{ fontWeight: 600 }}>Region</TableCell>
            {countries.map((c) => (
              <TableCell key={c.code}>
                <Chip label={c.region} size="small" sx={{ mr: 1 }} />
                {c.subregion}
              </TableCell>
            ))}
          </TableRow>

          <TableRow>
            <TableCell sx={{ fontWeight: 600 }}>Capital</TableCell>
            {countries.map((c) => (
              <TableCell key={c.code}>{formatList(c.capitals)}</TableCell>
            ))}
          </TableRow>

          <TableRow>
            <TableCell sx={{ fontWeight: 600 }}>Population</TableCell>
            {countries.map((c) => (
              <TableCell key={c.code}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {formatPopulationCompact(c.population)} ({formatNumber(c.population)})
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={(c.population / maxPop) * 100}
                  sx={{ mt: 0.5, height: 6, borderRadius: 3 }}
                />
              </TableCell>
            ))}
          </TableRow>

          <TableRow>
            <TableCell sx={{ fontWeight: 600 }}>Area</TableCell>
            {countries.map((c) => (
              <TableCell key={c.code}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {formatArea(c.areaKm2)}
                </Typography>
                <LinearProgress
                  color="secondary"
                  variant="determinate"
                  value={(c.areaKm2 / maxArea) * 100}
                  sx={{ mt: 0.5, height: 6, borderRadius: 3 }}
                />
              </TableCell>
            ))}
          </TableRow>

          <TableRow>
            <TableCell sx={{ fontWeight: 600 }}>Density</TableCell>
            {countries.map((c) => (
              <TableCell key={c.code}>{formatDensity(c.densityPerKm2)}</TableCell>
            ))}
          </TableRow>

          <TableRow>
            <TableCell sx={{ fontWeight: 600 }}>Currencies</TableCell>
            {countries.map((c) => (
              <TableCell key={c.code}>{formatList(c.currencies)}</TableCell>
            ))}
          </TableRow>

          <TableRow>
            <TableCell sx={{ fontWeight: 600 }}>Languages</TableCell>
            {countries.map((c) => (
              <TableCell key={c.code}>{formatList(c.languages)}</TableCell>
            ))}
          </TableRow>
        </TableBody>
      </Table>
    </TableContainer>
  );
}