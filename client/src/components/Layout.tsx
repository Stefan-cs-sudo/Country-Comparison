import { useState, type FormEvent } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import {
  Alert,
  AppBar,
  Badge,
  Box,
  Button,
  Container,
  Drawer,
  IconButton,
  InputBase,
  List,
  ListItemButton,
  ListItemText,
  Snackbar,
  Toolbar,
  Typography,
} from '@mui/material';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import MenuIcon from '@mui/icons-material/Menu';
import PublicIcon from '@mui/icons-material/Public';
import SearchIcon from '@mui/icons-material/Search';
import StarIcon from '@mui/icons-material/Star';
import { useAppState } from '../context/ComparisonContext';

export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    selectedCodes, shortlist, notice, dispatchComparison,
    savedError, comparisonError, retrySaved, retryComparison,
  } = useAppState();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const compareHref =
    selectedCodes.length > 0 ? `/compare?codes=${selectedCodes.join(',')}` : '/compare';

  const navItems = [
    { label: 'Explore', to: '/', match: (p: string) => p === '/' || p.startsWith('/country') },
    {
      label: 'Compare',
      to: compareHref,
      match: (p: string) => p.startsWith('/compare'),
      badge: selectedCodes.length,
      icon: <CompareArrowsIcon fontSize="small" />,
    },
    {
      label: 'Shortlist',
      to: '/shortlist',
      match: (p: string) => p.startsWith('/shortlist'),
      badge: shortlist.length,
      icon: <StarIcon fontSize="small" />,
    },
  ];

  function handleSearchSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : '/');
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <AppBar position="sticky" elevation={1}>
        <Toolbar sx={{ gap: 2, maxWidth: 1280, width: '100%', mx: 'auto' }}>
          <IconButton
            color="inherit"
            edge="start"
            aria-label="Open navigation menu"
            onClick={() => setMobileOpen(true)}
            sx={{ display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>

          <Box
            component={Link}
            to="/"
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              color: 'inherit',
              textDecoration: 'none',
              mr: 1,
            }}
          >
            <PublicIcon />
            <Typography variant="h6" component="span" noWrap>
              Country Compare
            </Typography>
          </Box>

          <Box
            component="nav"
            aria-label="Primary navigation"
            sx={{ display: { xs: 'none', md: 'flex' }, gap: 1 }}
          >
            {navItems.map((item) => {
              const active = item.match(location.pathname);
              return (
                <Button
                  key={item.label}
                  component={Link}
                  to={item.to}
                  color="inherit"
                  aria-current={active ? 'page' : undefined}
                  sx={{
                    bgcolor: active ? 'rgba(255,255,255,0.18)' : 'transparent',
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  {item.badge !== undefined ? (
                    <Badge badgeContent={item.badge} color="secondary" sx={{ pr: 1 }}>
                      {item.label}
                    </Badge>
                  ) : (
                    item.label
                  )}
                </Button>
              );
            })}
          </Box>

          <Box sx={{ flexGrow: 1 }} />

          <Box
            component="form"
            role="search"
            onSubmit={handleSearchSubmit}
            sx={{
              display: 'flex',
              alignItems: 'center',
              bgcolor: 'rgba(255,255,255,0.15)',
              px: 1.5,
              py: 0.25,
              borderRadius: 1,
              width: { xs: 160, sm: 240 },
            }}
          >
            <InputBase
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Quick search..."
              inputProps={{ 'aria-label': 'Quick search countries by name' }}
              sx={{ color: 'inherit', flex: 1, fontSize: '0.9rem' }}
            />
            <IconButton type="submit" color="inherit" size="small" aria-label="Submit search">
              <SearchIcon fontSize="small" />
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)}>
        <Box sx={{ width: 240 }} role="presentation" onClick={() => setMobileOpen(false)}>
          <List aria-label="Mobile navigation">
            {navItems.map((item) => (
              <ListItemButton
                key={item.label}
                component={Link}
                to={item.to}
                selected={item.match(location.pathname)}
              >
                <ListItemText
                  primary={
                    item.badge !== undefined ? `${item.label} (${item.badge})` : item.label
                  }
                />
              </ListItemButton>
            ))}
          </List>
        </Box>
      </Drawer>

      <Container component="main" maxWidth="lg" sx={{ py: 4, flex: 1 }}>
        {savedError && <Alert severity="error" action={<Button onClick={retrySaved}>Retry</Button>}>
          Shortlist: {savedError}
        </Alert>}
        {comparisonError && <Alert severity="error" action={<Button onClick={retryComparison}>Retry</Button>}>
          Comparison: {comparisonError}
        </Alert>}
        <Outlet />
      </Container>

      <Snackbar
        open={Boolean(notice)}
        autoHideDuration={4000}
        onClose={() => dispatchComparison({ type: 'DISMISS_NOTICE' })}
      >
        <Alert
          severity="warning"
          variant="filled"
          onClose={() => dispatchComparison({ type: 'DISMISS_NOTICE' })}
        >
          {notice}
        </Alert>
      </Snackbar>
    </Box>
  );
}