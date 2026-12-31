import type { Country, RawCountry } from '../types/country';

export function normalizeCountry(raw: RawCountry): Country {
  const commonName = raw.name?.common?.trim() || 'Unknown country';
  const officialName = raw.name?.official?.trim() || commonName;
  const population = typeof raw.population === 'number' && Number.isFinite(raw.population) && raw.population >= 0
    ? raw.population : null;
  const areaKm2 = typeof raw.area === 'number' && Number.isFinite(raw.area) && raw.area >= 0 ? raw.area : null;

  const currencies = raw.currencies
    ? Object.entries(raw.currencies).map(([code, details]) => {
        const label = details?.name ?? code;
        return details?.symbol ? `${label} (${details.symbol})` : label;
      })
    : [];

  const languages = raw.languages
    ? Object.values(raw.languages).filter((language): language is string => Boolean(language))
    : [];

  return {
    code: raw.cca3.toUpperCase(),
    commonName,
    officialName,
    flagUrl: raw.flags?.svg || raw.flags?.png || '',
    flagAlt: raw.flags?.alt?.trim() || `Flag of ${commonName}`,
    capitals: raw.capital?.filter(Boolean) ?? [],
    region: raw.region?.trim() || 'Other',
    subregion: raw.subregion?.trim() || 'N/A',
    population,
    areaKm2,
    densityPerKm2: population !== null && areaKm2 !== null && areaKm2 > 0 ? population / areaKm2 : null,
    currencies,
    languages,
  };
}