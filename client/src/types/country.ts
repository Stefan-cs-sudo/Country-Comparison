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

export interface Country {
  code: string;
  commonName: string;
  officialName: string;
  flagUrl: string;
  flagAlt: string;
  capitals: string[];
  region: string;
  subregion: string;
  population: number | null;
  areaKm2: number | null;
  densityPerKm2: number | null;
  currencies: string[];
  languages: string[];
}

export interface ShortlistEntry {
  code: string;
  note: string;
  savedAt: string;
}