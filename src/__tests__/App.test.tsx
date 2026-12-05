/* oxlint-disable react/react-in-jsx-scope */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { ThemeProvider } from '@mui/material';
import { AppRoutes } from '../App';
import { appTheme } from '../theme';
import starterData from '../data/starterCountries.json';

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
  const objects = starterData.fallbackCountries.map((country) => ({
    names: country.name,
    codes: { alpha_3: country.cca3 },
    flag: {
      url_svg: country.flags?.svg,
      description: country.flags?.alt,
    },
    capitals: (country.capital ?? []).map((name) => ({ name })),
    region: country.region,
    subregion: country.subregion,
    population: country.population,
    area: { kilometers: country.area },
    currencies: Object.entries(country.currencies ?? {}).map(([code, currency]) => ({
      code,
      ...currency,
    })),
    languages: Object.entries(country.languages ?? {}).map(([iso639_3, name]) => ({
      iso639_3,
      name,
    })),
  }));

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
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => countriesApiResponse(),
      }),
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

  it('renders a useful 404 page on unknown routes', () => {
    renderAt('/does-not-exist');
    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /go to explorer/i })).toBeInTheDocument();
  });
});