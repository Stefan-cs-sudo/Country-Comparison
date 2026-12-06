import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useCountries } from '../hooks/useCountries';

function page(
  commonName: string,
  offset: number,
  more: boolean,
  codes: { alpha_3: string; alpha_2?: string } = {
    alpha_3: commonName.slice(0, 3).toUpperCase(),
  },
) {
  return {
    data: {
      objects: [
        {
          names: { common: commonName, official: commonName },
          codes,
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

  it('loads every v5 page and sorts the normalized countries', async () => {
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

  it('continues loading when a record has no alpha-3 code but has alpha-2', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => page('Abkhazia', 0, false, { alpha_3: '', alpha_2: 'AB' }),
      }),
    );

    const { result } = renderHook(() => useCountries());
    await waitFor(() => expect(result.current.status).toBe('success'));

    expect(result.current.countries).toHaveLength(1);
    expect(result.current.countries[0].code).toBe('AB');
  });
});
