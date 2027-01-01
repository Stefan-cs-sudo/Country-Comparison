import { describe, expect, it } from 'vitest';
import { normalizeCountry } from '../utils/normalizeCountry';
import { formatArea, formatDensity, formatPopulationCompact } from '../utils/formatters';

describe('normalizeCountry', () => {
  it('flattens nested REST Countries records', () => {
    const result = normalizeCountry({
      cca3: 'sen',
      name: { common: 'Senegal', official: 'Republic of Senegal' },
      flags: { svg: 'https://flagcdn.com/sn.svg', alt: 'Flag of Senegal' },
      capital: ['Dakar'],
      region: 'Africa',
      subregion: 'Western Africa',
      population: 18593258,
      area: 196722,
      currencies: { XOF: { name: 'West African CFA franc', symbol: 'Fr' } },
      languages: { fra: 'French' },
    });

    expect(result.code).toBe('SEN');
    expect(result.capitals).toEqual(['Dakar']);
    expect(result.currencies).toEqual(['West African CFA franc (Fr)']);
    expect(result.languages).toEqual(['French']);
    expect(result.densityPerKm2).toBeCloseTo(94.5, 1);
  });

  it('handles missing optional fields safely', () => {
    const result = normalizeCountry({
      cca3: 'ATA',
      name: { common: 'Antarctica' },
      population: 1000,
      area: 0,
    });

    expect(result.capitals).toEqual([]);
    expect(result.currencies).toEqual([]);
    expect(result.languages).toEqual([]);
    expect(result.densityPerKm2).toBeNull();
    expect(result.flagAlt).toBe('Flag of Antarctica');
    const missing = normalizeCountry({ cca3: 'XXX' });
    expect(missing.population).toBeNull();
    expect(missing.areaKm2).toBeNull();
    expect(missing.densityPerKm2).toBeNull();
    expect(normalizeCountry({ cca3: 'XXX', population: 0, area: 1 }).densityPerKm2).toBe(0);
  });
});

describe('formatters', () => {
  it('formats large numbers concisely', () => {
    expect(formatPopulationCompact(124500000)).toBe('124.5M');
    expect(formatArea(551695)).toBe('551,695 km²');
    expect(formatDensity(null)).toBe('N/A');
    expect(formatPopulationCompact(null)).toBe('Not available');
    expect(formatArea(null)).toBe('Not available');
  });
});