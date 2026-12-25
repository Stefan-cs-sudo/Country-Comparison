import { Alert, Box, Button, Grid, Paper, Skeleton, Stack, Typography } from '@mui/material';

export function LoadingGrid() {
  return (
    <Grid container spacing={3} aria-label="Loading countries">
      {Array.from({ length: 6 }).map((_, index) => (
        <Grid key={index} size={{ xs: 12, sm: 6, md: 4 }}>
          <Paper sx={{ p: 2 }}>
            <Skeleton variant="rectangular" height={140} sx={{ mb: 1.5, borderRadius: 1 }} />
            <Skeleton width="60%" height={28} />
            <Skeleton width="80%" />
            <Skeleton width="45%" />
          </Paper>
        </Grid>
      ))}
    </Grid>
  );
}

export function ErrorBanner({
  message,
  onRetry,
  onUseFallback,
}: {
  message: string;
  onRetry: () => void;
  onUseFallback?: () => void;
}) {
  return (
    <Alert
      severity="error"
      action={
        <Stack direction="row" spacing={1}>
          <Button color="inherit" size="small" onClick={onRetry}>
            Retry
          </Button>
          {onUseFallback && (
            <Button color="inherit" size="small" variant="outlined" onClick={onUseFallback}>
              Load Starter Data
            </Button>
          )}
        </Stack>
      }
    >
      {message}
    </Alert>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <Box
      sx={{
        textAlign: 'center',
        py: 6,
        px: 2,
        bgcolor: 'background.paper',
        borderRadius: 2,
        border: '1px dashed',
        borderColor: 'divider',
      }}
    >
      <Typography variant="h6" gutterBottom>
        {title}
      </Typography>
      <Typography color="text.secondary" sx={{ mb: actionLabel ? 2 : 0 }}>
        {description}
      </Typography>
      {actionLabel && onAction && (
        <Button variant="contained" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </Box>
  );
}