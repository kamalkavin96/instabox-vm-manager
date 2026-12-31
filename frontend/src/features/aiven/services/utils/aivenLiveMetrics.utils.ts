import type { MetricPeriod, MetricPoint, MetricSeries } from '../types/aivenLiveMetrics.types';

export const PERIODS = [
  { value: 'hour', label: 'Last hour', interval: 30 },
  { value: 'day', label: 'Last day', interval: 300 },
  { value: 'week', label: 'Last week', interval: 1800 },
  { value: 'month', label: 'Last month', interval: 10800 },
  { value: 'year', label: 'Last year', interval: 86400 },
] as const;

export function latestPoint(series: MetricSeries): MetricPoint | null {
  // Deliberately use the latest timestamp, even if the latest sample is null.
  // Do not silently present an older reading as current.
  let latest: MetricPoint | null = null;
  for (const point of series.points) {
    if (Number.isFinite(point.timestamp) && (!latest || point.timestamp >= latest.timestamp)) latest = point;
  }
  return latest;
}

export function isStale(point: MetricPoint | null, period: MetricPeriod, now: number): boolean {
  const interval = PERIODS.find(item => item.value === period)?.interval ?? 30;
  return !point || point.value == null || !Number.isFinite(point.value) || now - point.timestamp > interval * 4_000;
}

export function capacityEstimate(percent: number | null, capacity: number | null): { used: number; remaining: number } | null {
  if (percent == null || capacity == null || !Number.isFinite(percent) || !Number.isFinite(capacity)
      || percent < 0 || percent > 100 || capacity <= 0) return null;
  return { used: capacity * percent / 100, remaining: capacity * (100 - percent) / 100 };
}

export function formatAmount(number: number): string {
  return number.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

export function formatMeasurement(value: number | null, unit: string): string {
  if (value == null || !Number.isFinite(value)) return '—';
  if (unit === 'B/s') {
    const units = ['B/s', 'KiB/s', 'MiB/s', 'GiB/s'];
    const index = value > 0 ? Math.max(0, Math.min(3, Math.floor(Math.log(value) / Math.log(1024)))) : 0;
    return formatAmount(value / 1024 ** index) + ' ' + units[index];
  }
  return formatAmount(value) + (unit === '%' ? '%' : unit ? ' ' + unit : '');
}

// Preserve real sample spacing and gaps; null points never become zero.
export function chartSegments(points: MetricPoint[], minTime: number, maxTime: number, maxValue: number): string[] {
  const segments: string[] = [];
  let current = '';
  for (const point of [...points].sort((a, b) => a.timestamp - b.timestamp)) {
    if (point.value == null || !Number.isFinite(point.value) || !Number.isFinite(point.timestamp)) {
      if (current) segments.push(current);
      current = '';
      continue;
    }
    const x = 8 + 484 * ((point.timestamp - minTime) / Math.max(1, maxTime - minTime));
    const y = 90 - 78 * (point.value / Math.max(1, maxValue));
    current += (current ? ' L ' : 'M ') + x.toFixed(2) + ' ' + y.toFixed(2);
  }
  if (current) segments.push(current);
  return segments;
}
