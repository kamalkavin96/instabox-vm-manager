export type MetricPeriod = 'hour' | 'day' | 'week' | 'month' | 'year';
export interface MetricPoint { timestamp: number; value: number | null }
export interface MetricSeries { label: string; points: MetricPoint[] }
export interface LiveMetric { key: string; series: MetricSeries[] }
export interface LiveMetricsResponse {
  period: MetricPeriod;
  fetchedAt: string;
  metrics: LiveMetric[];
  unreadableMetrics: string[];
}
