/* oxlint-disable react/react-in-jsx-scope */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { ThemeProvider } from '@mui/material';
import { AppRoutes } from '../App';
import { appTheme } from '../theme';
import starterData from '../data/starterCountries.json';
import { normalizeCountry } from '../utils/normalizeCountry';

function renderAt(route: string) {
  return render(
    <ThemeProvider theme={appTheme}>
      <MemoryRouter initialEntries={[route]}>
        <AppRoutes />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

function countriesApiResponse() {
  const objects = starterData.fallbackCountries.map(normalizeCountry);

  return {
    data: {
      objects,
      meta: { total: objects.length, count: objects.length, limit: 100, offset: 0, more: false },
    },
  };
}

describe('Country Comparison App', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (path: string) => ({
        ok: true,
        json: async () => path === '/api/saved'
          ? { entries: [] }
          : path === '/api/comparisons'
            ? { codes: [] }
            : countriesApiResponse(),
      })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads countries, filters by name, and navigates to side-by-side comparison', async () => {
    const user = userEvent.setup();
    renderAt('/');

    expect(await screen.findByText('Senegal')).toBeInTheDocument();
    expect(screen.getByText('Japan')).toBeInTheDocument();

    // Filter by search input
    await user.type(screen.getByLabelText(/search by country or capital/i), 'Dakar');
    expect(screen.getByText('Senegal')).toBeInTheDocument();
    expect(screen.queryByText('Japan')).not.toBeInTheDocument();

    // Reset filter and select 2 countries for comparison
    await user.click(screen.getByRole('button', { name: /reset/i }));
    const compareButtons = screen.getAllByRole('button', { name: /^compare$/i });
    await user.click(compareButtons[0]);
    await user.click(compareButtons[1]);

    await user.click(screen.getByRole('link', { name: /compare selected \(2\)/i }));
    expect(screen.getByRole('heading', { name: /compare countries/i })).toBeInTheDocument();
    expect(screen.getByRole('table', { name: /side-by-side country comparison/i })).toBeInTheDocument();
  });

  it('renders a useful 404 page on unknown routes', async () => {
    renderAt('/does-not-exist');
    expect(await screen.findByText('404')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /go to explorer/i })).toBeInTheDocument();
  });

  it('hydrates saved selections and retries a failed shortlist save', async () => {
    const user = userEvent.setup();
    let failed = false;
    const fetchMock = vi.fn().mockImplementation(async (path: string, options?: RequestInit) => {
      if (path === '/api/saved' && options?.method === 'PUT') {
        if (!failed) {
          failed = true;
          return { ok: false, status: 500 };
        }
        return { ok: true, json: async () => ({}) };
      }
      return {
        ok: true,
        json: async () => path === '/api/saved'
          ? { entries: [{ code: 'JPN', note: 'Trip', savedAt: '2026-01-01T00:00:00.000Z' }] }
          : path === '/api/comparisons'
            ? { codes: ['JPN'] }
            : countriesApiResponse(),
      };
    });
    vi.stubGlobal('fetch', fetchMock);
    renderAt('/');
    expect(await screen.findByRole('button', { name: /remove japan from shortlist/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^compare$/i })).toHaveAttribute('href', '/compare?codes=JPN');
    await user.click(screen.getByRole('button', { name: /remove japan from shortlist/i }));
    expect(await screen.findByText(/changes are not saved/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /retry/i }));
    await waitFor(() => expect(screen.queryByText(/changes are not saved/i)).not.toBeInTheDocument());
    const writes = fetchMock.mock.calls.filter(([path, options]) =>
      path === '/api/saved' && options?.method === 'PUT',
    );
    expect(writes).toHaveLength(2);
    expect(JSON.parse(writes[1][1].body)).toEqual({ entries: [] });
  });
});