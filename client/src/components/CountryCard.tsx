import { Link } from 'react-router';
import {
  Button,
  Card,
  CardActions,
  CardContent,
  CardMedia,
  Chip,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import type { Country } from '../types/country';
import { formatArea, formatList, formatPopulationCompact } from '../utils/formatters';

interface CountryCardProps {
  country: Country;
  isSelectedForCompare: boolean;
  isShortlisted: boolean;
  onToggleCompare: (code: string) => void;
  onToggleShortlist: (code: string) => void;
}

export function CountryCard({
  country,
  isSelectedForCompare,
  isShortlisted,
  onToggleCompare,
  onToggleShortlist,
}: CountryCardProps) {
  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {country.flagUrl && (
        <CardMedia
          component="img"
          height="150"
          image={country.flagUrl}
          alt={country.flagAlt}
          sx={{ objectFit: 'contain', borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'grey.100' }}
        />
      )}

      <CardContent sx={{ flex: 1 }}>
        <Stack
          direction="row"
          spacing={1}
          sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}
        >
          <Typography
            variant="h6"
            component={Link}
            to={`/country/${country.code}`}
            sx={{ color: 'text.primary', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
          >
            {country.commonName}
          </Typography>
          <Chip label={country.region} size="small" />
        </Stack>

        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          <strong>Capital:</strong> {formatList(country.capitals)}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          <strong>Population:</strong> {formatPopulationCompact(country.population)}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          <strong>Area:</strong> {formatArea(country.areaKm2)}
        </Typography>
      </CardContent>

      <CardActions sx={{ justifyContent: 'space-between', px: 2, pb: 2 }}>
        <Button
          size="small"
          variant={isSelectedForCompare ? 'contained' : 'outlined'}
          startIcon={<CompareArrowsIcon />}
          onClick={() => onToggleCompare(country.code)}
          aria-pressed={isSelectedForCompare}
        >
          {isSelectedForCompare ? 'Comparing' : 'Compare'}
        </Button>

        <IconButton
          color={isShortlisted ? 'secondary' : 'default'}
          aria-label={
            isShortlisted
              ? `Remove ${country.commonName} from shortlist`
              : `Save ${country.commonName} to shortlist`
          }
          onClick={() => onToggleShortlist(country.code)}
        >
          {isShortlisted ? <StarIcon /> : <StarBorderIcon />}
        </IconButton>
      </CardActions>
    </Card>
  );
}