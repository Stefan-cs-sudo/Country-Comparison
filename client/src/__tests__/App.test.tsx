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
    window.sessionStorage.clear();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (path: string) => ({
        ok: true,
        json: async () => path === '/api/saved'
          ? { entries: [] }
          : path === '/api/comparisons'
            ? { comparisons: [] }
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

  it('shows comparison insights and accessible table headings', async () => {
    renderAt('/compare?codes=SEN,JPN');
    expect(await screen.findByRole('heading', { name: 'At a glance' })).toBeInTheDocument();
    expect(screen.getByText(/Japan has .* more people than Senegal/)).toBeInTheDocument();
    expect(screen.getByRole('rowheader', { name: 'Population' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Scrollable country comparison' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByText(/Bars compare each value/)).toBeInTheDocument();
  });

  it('does not compare missing population values as zero', async () => {
    const countries = starterData.fallbackCountries.slice(0, 2).map(normalizeCountry);
    countries[0].population = null;
    countries[0].densityPerKm2 = null;
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async (path: string) => ({
      ok: true, json: async () => path === '/api/saved'
        ? { entries: [] }
        : path === '/api/comparisons'
          ? { comparisons: [] }
          : { data: { objects: countries, meta: { count: 2, offset: 0, more: false } } },
    })));
    renderAt(`/compare?codes=${countries.map((country) => country.code).join(',')}`);
    expect(await screen.findByText('Not available')).toBeInTheDocument();
    expect(screen.queryByText(/more people than/)).not.toBeInTheDocument();
    expect(screen.getByText(/more area than/)).toBeInTheDocument();
  });

  it('offers starter data on a direct comparison when the country API fails', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async (path: string) => {
      if (path.startsWith('/api/countries')) {
        return { ok: false, status: 503, json: async () => ({ error: 'Country data unavailable' }) };
      }
      return { ok: true, json: async () => path === '/api/saved' ? { entries: [] } : { comparisons: [] } };
    }));
    renderAt('/compare?codes=SEN,JPN');
    expect(await screen.findByText('Country data unavailable')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /load starter data/i }));
    expect(await screen.findByRole('table', { name: /side-by-side country comparison/i })).toBeInTheDocument();
    expect(screen.getByText(/Source: bundled starter data/)).toBeInTheDocument();
  });

  it('shows the source and result count and filters with the keyboard', async () => {
    const user = userEvent.setup();
    renderAt('/');
    const search = await screen.findByRole('textbox', { name: /search by country or capital/i });
    expect(screen.getByText(/Last refresh date unavailable/)).toBeInTheDocument();
    await user.click(search);
    await user.keyboard('Tokyo');
    expect(screen.getByRole('status')).toHaveTextContent('1 result');
    expect(screen.getByText('Japan')).toBeInTheDocument();
  });

  it('limits the explorer list and shows more on request', async () => {
    const user = userEvent.setup();
    const country = normalizeCountry(starterData.fallbackCountries[0]);
    const objects = Array.from({ length: 25 }, (_, index) => ({
      ...country, code: `C${index}`, commonName: `Country ${String(index).padStart(2, '0')}`,
    }));
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async (path: string) => ({
      ok: true, json: async () => path === '/api/saved'
        ? { entries: [] }
        : { data: { objects, meta: { count: objects.length, offset: 0, more: false } } },
    })));
    renderAt('/');
    expect(await screen.findByText('25 results (showing 24)')).toBeInTheDocument();
    expect(screen.queryByText('Country 24')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /show more countries/i }));
    expect(screen.getByText('Country 24')).toBeInTheDocument();
  });

  it('hydrates saved selections and retries a failed shortlist save', async () => {
    const user = userEvent.setup();
    let failed = false;
    const fetchMock = vi.fn().mockImplementation(async (path: string, options?: RequestInit) => {
      if (path === '/api/saved/JPN' && options?.method === 'DELETE') {
        if (!failed) {
          failed = true;
          return { ok: false, status: 500 };
        }
        return { ok: true, status: 204 };
      }
      return {
        ok: true,
        json: async () => path === '/api/saved'
          ? { entries: [{ code: 'JPN', note: 'Trip', savedAt: '2026-01-01T00:00:00.000Z' }] }
          : countriesApiResponse(),
      };
    });
    vi.stubGlobal('fetch', fetchMock);
    window.sessionStorage.setItem('country-comparison:session-codes', JSON.stringify(['JPN']));
    renderAt('/');
    expect(await screen.findByRole('button', { name: /remove japan from shortlist/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^compare$/i })).toHaveAttribute('href', '/compare?codes=JPN');
    await user.click(screen.getByRole('button', { name: /remove japan from shortlist/i }));
    expect(await screen.findByText(/changes are not saved/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /retry/i }));
    await waitFor(() => expect(screen.queryByText(/changes are not saved/i)).not.toBeInTheDocument());
    const writes = fetchMock.mock.calls.filter(([path, options]) =>
      path === '/api/saved/JPN' && options?.method === 'DELETE',
    );
    expect(writes).toHaveLength(2);
  });

  it('saves a note only after server confirmation and reloads it', async () => {
    const user = userEvent.setup();
    let note = '';
    let finishSave: (() => void) | undefined;
    const fetchMock = vi.fn().mockImplementation(async (path: string, options?: RequestInit) => {
      if (path === '/api/saved/JPN' && options?.method === 'PATCH') {
        await new Promise<void>((resolve) => { finishSave = resolve; });
        note = JSON.parse(String(options.body)).note;
        return { ok: true, status: 200 };
      }
      return {
        ok: true,
        json: async () => path === '/api/saved'
          ? { entries: [{ code: 'JPN', note, savedAt: '2026-01-01T00:00:00.000Z' }] }
          : countriesApiResponse(),
      };
    });
    vi.stubGlobal('fetch', fetchMock);
    const { unmount } = renderAt('/shortlist');
    const field = await screen.findByLabelText('Personal note');
    await user.type(field, '  Visit Kyoto  ');
    await user.click(screen.getByRole('button', { name: /^save$/i }));
    expect(await screen.findByText('Saving note...')).toBeInTheDocument();
    expect(screen.queryByText('Note saved.')).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/saved/JPN', expect.objectContaining({
      method: 'PATCH', body: JSON.stringify({ note: 'Visit Kyoto' }),
    }));
    expect(finishSave).toBeDefined();
    finishSave?.();
    expect(await screen.findByText('Note saved.')).toBeInTheDocument();
    unmount();
    renderAt('/shortlist');
    expect(await screen.findByLabelText('Personal note')).toHaveValue('Visit Kyoto');
  });

  it('validates note length and reports failed saves until retry succeeds', async () => {
    const user = userEvent.setup();
    let attempts = 0;
    const fetchMock = vi.fn().mockImplementation(async (path: string, options?: RequestInit) => {
      if (path === '/api/saved/JPN' && options?.method === 'PATCH') {
        attempts += 1;
        return { ok: attempts > 1, status: attempts > 1 ? 200 : 500 };
      }
      return {
        ok: true,
        json: async () => path === '/api/saved'
          ? { entries: [{ code: 'JPN', note: '', savedAt: '2026-01-01T00:00:00.000Z' }] }
          : countriesApiResponse(),
      };
    });
    vi.stubGlobal('fetch', fetchMock);
    renderAt('/shortlist');
    const field = await screen.findByLabelText('Personal note');
    await user.click(field);
    await user.paste('x'.repeat(121));
    await user.click(screen.getByRole('button', { name: /^save$/i }));
    expect(screen.getByText('Note must be 120 characters or fewer.')).toBeInTheDocument();
    expect(attempts).toBe(0);
    await user.clear(field);
    await user.paste('x'.repeat(120));
    await user.click(screen.getByRole('button', { name: /^save$/i }));
    expect(await screen.findByText('Note not saved. Retry above.')).toBeInTheDocument();
    expect(screen.queryByText('Note saved.')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(await screen.findByText('Note saved.')).toBeInTheDocument();
    expect(attempts).toBe(2);
  });

  it('does not confirm a newer note when an older save finishes', async () => {
    const user = userEvent.setup();
    const finishes: Array<() => void> = [];
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async (path: string, options?: RequestInit) => {
      if (path === '/api/saved/JPN' && options?.method === 'PATCH') {
        await new Promise<void>((resolve) => { finishes.push(resolve); });
        return { ok: true, status: 200 };
      }
      return {
        ok: true,
        json: async () => path === '/api/saved'
          ? { entries: [{ code: 'JPN', note: '', savedAt: '2026-01-01T00:00:00.000Z' }] }
          : countriesApiResponse(),
      };
    }));
    renderAt('/shortlist');
    const field = await screen.findByLabelText('Personal note');
    await user.type(field, 'First');
    await user.click(screen.getByRole('button', { name: /^save$/i }));
    await user.clear(field);
    await user.type(field, 'Second');
    await user.click(screen.getByRole('button', { name: /^save$/i }));
    finishes[0]();
    await waitFor(() => expect(finishes).toHaveLength(2));
    expect(screen.getByText('Saving note...')).toBeInTheDocument();
    expect(screen.queryByText('Note saved.')).not.toBeInTheDocument();
    finishes[1]();
    expect(await screen.findByText('Note saved.')).toBeInTheDocument();
  });
});