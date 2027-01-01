import { Typography } from '@mui/material';

interface Props {
  usingFallback: boolean;
  lastRefreshedAt: string | null;
}

export function CountryDataSource({ usingFallback, lastRefreshedAt }: Props) {
  return (
    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
      {usingFallback ? 'Source: bundled starter data; refresh date unavailable.' : (
        <>Source: <a href="https://restcountries.com/" target="_blank" rel="noreferrer">REST Countries</a>.
          {' '}{lastRefreshedAt
            ? `Last refreshed: ${new Date(lastRefreshedAt).toLocaleString()}.`
            : 'Last refresh date unavailable.'}
        </>
      )}{' '}Statistics may be from different years. The catalogue includes some territories;
      entries without an alpha-2 or alpha-3 code are excluded.
    </Typography>
  );
}
