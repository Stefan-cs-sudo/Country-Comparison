import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useCountries } from '../hooks/useCountries';

function page(
  commonName: string,
  offset: number,
  more: boolean,
  code = commonName.slice(0, 3).toUpperCase(),
) {
  return {
    data: {
      objects: [
        {
          commonName,
          code,
        },
      ],
      meta: { count: 1, offset, more },
    },
  };
}

describe('useCountries', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads every API page and sorts the normalized countries', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => page('Japan', 0, true),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => page('France', 1, false),
      });
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useCountries());
    await waitFor(() => expect(result.current.status).toBe('success'));

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toContain('offset=0');
    expect(fetchMock.mock.calls[1][0]).toContain('offset=1');
    expect(result.current.countries.map((country) => country.commonName)).toEqual([
      'France',
      'Japan',
    ]);
  });

  it('accepts a normalized country with an alpha-2 code', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => page('Abkhazia', 0, false, 'AB'),
      }),
    );

    const { result } = renderHook(() => useCountries());
    await waitFor(() => expect(result.current.status).toBe('success'));

    expect(result.current.countries).toHaveLength(1);
    expect(result.current.countries[0].code).toBe('AB');
  });

  it('exposes the refresh time returned with the catalogue', async () => {
    const response = page('Japan', 0, false);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: { ...response.data, meta: { ...response.data.meta, lastRefreshedAt: '2026-12-30T12:00:00.000Z' } },
      }),
    }));
    const { result } = renderHook(() => useCountries());
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.lastRefreshedAt).toBe('2026-12-30T12:00:00.000Z');
  });
});
