import { Link } from 'react-router';
import { Box, Button, Stack, Typography } from '@mui/material';

export function NotFoundPage() {
  return (
    <Box sx={{ textAlign: 'center', py: 8 }}>
      <Typography variant="h2" color="primary" gutterBottom sx={{ fontWeight: 800 }}>
        404
      </Typography>
      <Typography variant="h5" gutterBottom>
        Page not found
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        The route you visited does not exist. Jump back into the explorer or your saved list.
      </Typography>
      <Stack direction="row" spacing={2} sx={{ justifyContent: 'center' }}>
        <Button component={Link} to="/" variant="contained">
          Go to Explorer
        </Button>
        <Button component={Link} to="/compare" variant="outlined">
          Open Compare
        </Button>
      </Stack>
    </Box>
  );
}