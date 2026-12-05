import type { Country, RawCountry, RestCountriesV5Record } from '../types/country';

export function normalizeCountry(raw: RawCountry): Country {
  const commonName = raw.name?.common?.trim() || 'Unknown country';
  const officialName = raw.name?.official?.trim() || commonName;
  const population = typeof raw.population === 'number' && raw.population >= 0 ? raw.population : 0;
  const areaKm2 = typeof raw.area === 'number' && raw.area >= 0 ? raw.area : 0;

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
    densityPerKm2: areaKm2 > 0 ? population / areaKm2 : null,
    currencies,
    languages,
  };
}

export function normalizeV5Country(raw: RestCountriesV5Record): Country {
  const code = raw.codes?.alpha_3;
  if (!code) {
    throw new Error('REST Countries v5 returned a country without an alpha-3 code.');
  }

  const currencies = Object.fromEntries(
    (raw.currencies ?? [])
      .filter((currency): currency is typeof currency & { code: string } => Boolean(currency.code))
      .map(({ code: currencyCode, name, symbol }) => [
        currencyCode,
        { name, symbol },
      ]),
  );
  const languages = Object.fromEntries(
    (raw.languages ?? []).map((language, index) => [
      language.iso639_3 || String(index),
      language.name,
    ]),
  );

  return normalizeCountry({
    cca3: code,
    name: raw.names,
    flags: {
      svg: raw.flag?.url_svg,
      png: raw.flag?.url_png,
      alt: raw.flag?.description,
    },
    capital: raw.capitals?.map(({ name }) => name ?? '').filter(Boolean),
    region: raw.region,
    subregion: raw.subregion,
    population: raw.population,
    area: raw.area?.kilometers,
    currencies,
    languages,
  });
}