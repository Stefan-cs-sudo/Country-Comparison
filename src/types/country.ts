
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
