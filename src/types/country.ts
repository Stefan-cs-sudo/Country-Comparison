export interface RawCountry {
  cca3: string;
  name?: {
    common?: string;
    official?: string;
  };
  flags?: {
    svg?: string;
    png?: string;
    alt?: string;
  };
  capital?: string[];
  region?: string;
  subregion?: string;
  population?: number;
  area?: number;
  currencies?: Record<string, { name?: string; symbol?: string } | undefined>;
  languages?: Record<string, string | undefined>;
}

export interface RestCountriesV5Record {
  names?: {
    common?: string;
    official?: string;
  };
  codes?: {
    alpha_2?: string;
    alpha_3?: string;
  };
  flag?: {
    url_svg?: string;
    url_png?: string;
    description?: string;
  };
  capitals?: Array<{ name?: string }>;
  region?: string;
  subregion?: string;
  population?: number;
  area?: {
    kilometers?: number;
  };
  currencies?: Array<{
    code?: string;
    name?: string;
    symbol?: string;
  }>;
  languages?: Array<{
    iso639_3?: string;
    name?: string;
  }>;
}

export interface Country {
  code: string;
  commonName: string;
  officialName: string;
  flagUrl: string;
  flagAlt: string;
  capitals: string[];
  region: string;
  subregion: string;
  population: number;
  areaKm2: number;
  densityPerKm2: number | null;
  currencies: string[];
  languages: string[];
}

export interface ShortlistEntry {
  code: string;
  note: string;
  savedAt: string;
}