const compactFormatter = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

const fullNumberFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

const decimalFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
});

export function formatPopulationCompact(value: number): string {
  return compactFormatter.format(value);
}

export function formatNumber(value: number): string {
  return fullNumberFormatter.format(value);
}

export function formatArea(areaKm2: number): string {
  return `${fullNumberFormatter.format(areaKm2)} km²`;
}

export function formatDensity(density: number | null): string {
  if (density === null) return 'N/A';
  return `${decimalFormatter.format(density)} / km²`;
}

export function formatList(items: string[], fallback = 'Not listed'): string {
  return items.length > 0 ? items.join(', ') : fallback;
}