import { useEffect, useState } from 'react';
import {
  Activity, Cpu, HardDrive, MemoryStick, Network, ArrowDownToLine,
  ArrowUpFromLine, RefreshCw, AlertTriangle, Clock3,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { AivenService } from '../types/aivenService.types';
import type { LiveMetric, LiveMetricsResponse, MetricPeriod, MetricSeries } from '../types/aivenLiveMetrics.types';
import { fetchLiveMetrics } from '../services/aivenLiveMetricsApi';
import {
  PERIODS, capacityEstimate, chartSegments, formatAmount, formatMeasurement, isStale, latestPoint,
} from '../utils/aivenLiveMetrics.utils';

const METRICS = [
  { key: 'cpu_usage', label: 'CPU utilization', unit: '%', icon: Cpu, color: '#3b82f6' },
  { key: 'mem_usage', label: 'Memory utilization', unit: '%', icon: MemoryStick, color: '#8b5cf6' },
  { key: 'disk_usage', label: 'Disk utilization', unit: '%', icon: HardDrive, color: '#f59e0b' },
  { key: 'net_receive', label: 'Network receive', unit: 'B/s', icon: ArrowDownToLine, color: '#10b981' },
  { key: 'net_send', label: 'Network send', unit: 'B/s', icon: ArrowUpFromLine, color: '#06b6d4' },
  { key: 'disk_ioread', label: 'Disk read', unit: 'IOPS', icon: HardDrive, color: '#6366f1' },
  { key: 'disk_iowrites', label: 'Disk write', unit: 'IOPS', icon: HardDrive, color: '#ec4899' },
  { key: 'load_average', label: 'CPU load average (5 min)', unit: '', icon: Activity, color: '#d97706' },
] as const;

type Definition = typeof METRICS[number];
const SERIES_COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f97316', '#ec4899', '#06b6d4'];
const dateTime = (ms: number) => new Date(ms).toLocaleString();
const positive = (value: number | null): number | null => value != null && Number.isFinite(value) && value > 0 ? value : null;

function capacity(service: AivenService, key: string): { value: number; unit: string } | null {
  if (service.nodeCount !== 1) return null;
  const raw = key === 'cpu_usage' ? positive(service.nodeCpuCount)
    : key === 'mem_usage' ? positive(service.nodeMemoryMb)
    : key === 'disk_usage' ? positive(service.diskSpaceMb) : null;
  if (raw === null) return null;
  return key === 'cpu_usage' ? { value: raw, unit: 'vCPU' } : { value: raw / 1024, unit: 'GiB' };
}

function MetricChart({ series, definition }: { series: MetricSeries[]; definition: Definition }) {
  const points = series.flatMap(item => item.points).filter(point => Number.isFinite(point.timestamp));
  if (points.length === 0) return null;
  const min = points.reduce((value, point) => Math.min(value, point.timestamp), Infinity);
  const max = points.reduce((value, point) => Math.max(value, point.timestamp), -Infinity);
  const highest = definition.unit === '%' ? 100 : points.reduce((value, point) => Math.max(value, point.value ?? 0), 1);
  return (
    <div className="mt-3 min-w-0">
      <div className="mb-1 flex justify-between text-[10px] text-muted-foreground">
        <span>{formatMeasurement(highest, definition.unit)}</span><span>0{definition.unit === '%' ? '%' : ''}</span>
      </div>
      <svg viewBox="0 0 500 100" role="img" aria-label={definition.label + ' historical chart'} className="block h-28 w-full" preserveAspectRatio="none">
        {[12, 38, 64, 90].map(y => <line key={y} x1="8" y1={y} x2="492" y2={y} stroke="currentColor" opacity=".12" strokeDasharray="4 4" />)}
        {series.flatMap((item, index) => chartSegments(item.points, min, max, highest).map((path, part) => {
          const color = series.length === 1 ? definition.color : SERIES_COLORS[index % SERIES_COLORS.length];
          return path.includes(' L ') ? <path key={index + ':' + part} d={path} fill="none" stroke={color} strokeWidth="1.8" vectorEffect="non-scaling-stroke" /> :
            <path key={index + ':' + part} d={path + ' l 0.01 0'} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />;
        }))}
      </svg>
      <div className="flex justify-between gap-2 text-[10px] text-muted-foreground">
        <span>{dateTime(min)}</span><span className="text-right">{dateTime(max)}</span>
      </div>
    </div>
  );
}

function MetricCard({ definition, metric, service, period, now, staleFetch }: {
  definition: Definition; metric: LiveMetric | undefined; service: AivenService; period: MetricPeriod; now: number; staleFetch: boolean;
}) {
  const Icon = definition.icon;
  const series = metric?.series ?? [];
  // Capacity is from the last service synchronization, not a measured OS capacity.
  // Do not multiply cluster storage or average nodes. Only estimate absolute values for
  // unambiguous single-node, single-series resources.
  const allocation = series.length === 1 ? capacity(service, definition.key) : null;
  return (
    <section className="min-w-0 rounded-lg border bg-card p-4">
      <div className="flex items-center gap-2">
        <Icon className="size-4 shrink-0" style={{ color: definition.color }} />
        <h3 className="text-sm font-medium">{definition.label}</h3>
      </div>
      {series.length === 0 ? <p className="py-5 text-xs text-muted-foreground">No readings reported by Aiven.</p> :
        <div className="mt-3 space-y-3">
          {series.map((item, index) => {
            const point = latestPoint(item);
            const value = point?.value ?? null;
            const stale = staleFetch || isStale(point, period, now);
            const percent = definition.unit === '%' && value != null && value >= 0 && value <= 100;
            const estimate = allocation && percent ? capacityEstimate(value, allocation.value) : null;
            return <div key={index} className="min-w-0 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: series.length === 1 ? definition.color : SERIES_COLORS[index % SERIES_COLORS.length] }} />
                <span title={item.label} className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{item.label}</span>
                {stale && <span className="shrink-0 text-[10px] font-medium text-amber-600">Stale / unavailable</span>}
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-2xl font-semibold tabular-nums">{formatMeasurement(value, definition.unit)}</span>
                {percent && <span className="text-xs text-muted-foreground">{formatAmount(100 - value)}% {definition.key === 'cpu_usage' ? 'idle' : 'not used'}</span>}
              </div>
              {percent && <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full" style={{ width: value + '%', backgroundColor: value >= 90 ? '#ef4444' : value >= 75 ? '#f59e0b' : definition.color }} /></div>}
              {estimate && allocation && <div className="flex flex-wrap justify-between gap-1 text-[11px] text-muted-foreground">
                <span>Est. used: {formatAmount(estimate.used)} {allocation.unit}</span>
                <span>Est. remaining: {formatAmount(estimate.remaining)} {allocation.unit}</span>
                <span className="w-full">Synced allocation: {formatAmount(allocation.value)} {allocation.unit}</span>
              </div>}
              <p className="text-[10px] text-muted-foreground">Sample: {point ? dateTime(point.timestamp) : 'Not reported'}</p>
            </div>;
          })}
        </div>}
      <MetricChart series={series} definition={definition} />
    </section>
  );
}

export default function ServiceLiveMetrics({ service }: { service: AivenService }) {
  const [period, setPeriod] = useState<MetricPeriod>('hour');
  const [auto, setAuto] = useState(true);
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState<LiveMetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 10_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (service.serviceType.toLowerCase() === 'application') {
      setLoading(false);
      setError('This application service uses a different Aiven metrics API.');
      return;
    }
    let stopped = false;
    let inFlight = false;
    let timer: number | undefined;
    let controller: AbortController | undefined;
    const polling = auto && period === 'hour';
    function clearTimer() {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = undefined;
    }
    async function load() {
      if (stopped || inFlight) return;
      clearTimer();
      if (document.hidden) return;
      inFlight = true;
      controller = new AbortController();
      const signal = controller.signal;
      setLoading(true);
      let failed = false;
      try {
        const result = await fetchLiveMetrics(service.id, period, signal);
        if (!stopped && !signal.aborted) {
          setData(result);
          setError('');
          setNow(Date.now());
        }
      } catch (cause) {
        failed = true;
        if (!stopped && !signal.aborted) setError(cause instanceof Error ? cause.message : 'Could not load metrics.');
      } finally {
        inFlight = false;
        if (!stopped) {
          setLoading(false);
          if (polling && !document.hidden) timer = window.setTimeout(() => void load(), failed ? 120_000 : 30_000);
        }
      }
    }
    let dataNeeded = true;
    // Visibility resumes the last-hour polling; a hidden initial request also starts on return.
    const visible = () => {
      if (document.hidden) clearTimer();
      else if (polling || dataNeeded) {
        dataNeeded = false;
        void load();
      }
    };
    const timeout = window.setTimeout(() => {
      if (!document.hidden) dataNeeded = false;
      void load();
    }, 0);
    document.addEventListener('visibilitychange', visible);
    return () => {
      stopped = true;
      window.clearTimeout(timeout);
      clearTimer();
      controller?.abort();
      document.removeEventListener('visibilitychange', visible);
    };
  }, [service.id, service.serviceType, period, auto, revision]);

  const current = data?.period === period ? data : null;
  const readings = new Map(current?.metrics.map(metric => [metric.key, metric]) ?? []);
  const supported = service.serviceType.toLowerCase() !== 'application';
  const lastFetch = current ? new Date(current.fetchedAt).getTime() : NaN;
  const staleFetch = !!error || (period === 'hour' && Number.isFinite(lastFetch) && now - lastFetch > 120_000);
  return (
    <div className="w-full min-w-0 space-y-3">
      <div className="flex flex-wrap items-center gap-2 border-b pb-3">
        <Activity className="size-5 text-emerald-500" />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold">Live service metrics</h2>
          <p className="truncate text-xs text-muted-foreground" title={service.serviceName}>Source: Aiven · {service.serviceName}</p>
        </div>
        <select aria-label="Metrics time range" className="h-9 rounded-md border bg-background px-2 text-xs" value={period}
          onChange={event => { setError(''); setLoading(true); setPeriod(event.target.value as MetricPeriod); }}>
          {PERIODS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <input type="checkbox" checked={auto} disabled={period !== 'hour'} onChange={event => setAuto(event.target.checked)} /> Auto refresh
        </label>
        <Button variant="outline" size="sm" onClick={() => setRevision(value => value + 1)} disabled={loading || !supported}>
          <RefreshCw className={'size-4 text-blue-500 ' + (loading ? 'animate-spin' : '')} /> Refresh
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md border bg-muted/30 p-2 text-xs text-muted-foreground">
        <span><Clock3 className="mr-1 inline size-3" /> {current ? 'Fetched ' + dateTime(lastFetch) : loading ? 'Contacting Aiven…' : 'Not fetched'}</span>
        <span>Sampling: {PERIODS.find(item => item.value === period)?.interval ?? 30}s</span>
        {period === 'hour' && auto && <span className="text-emerald-600 dark:text-emerald-400">Refresh every 30s (while visible)</span>}
      </div>
      {error && <div role="alert" className="flex items-start gap-2 rounded-md border border-red-500/30 bg-red-500/5 p-3 text-xs text-red-600 dark:text-red-400">
        <AlertTriangle className="size-4 shrink-0" /><span>{error} {current ? 'Previous readings are marked stale.' : ''}</span>
      </div>}
      {!!current?.unreadableMetrics.length && <div role="status" className="rounded-md border border-amber-500/40 p-3 text-xs text-amber-700 dark:text-amber-400">
        Unrecognized or incomplete metric data: {current.unreadableMetrics.join(', ')}. No values were fabricated.
      </div>}
      <div className="flex flex-wrap gap-x-4 gap-y-1 rounded-md border p-3 text-xs">
        <span className="font-medium"><Network className="mr-1 inline size-4 text-blue-500" /> Last synced allocation</span>
        <span>Nodes: {service.nodeCount ?? '—'}</span>
        <span>vCPU per node: {service.nodeCpuCount ?? '—'}</span>
        <span>RAM per node: {service.nodeMemoryMb != null ? formatAmount(service.nodeMemoryMb / 1024) + ' GiB' : '—'}</span>
        <span>Reported disk allocation: {service.diskSpaceMb != null ? formatAmount(service.diskSpaceMb / 1024) + ' GiB' : '—'}</span>
      </div>
      <p className="text-xs text-muted-foreground">Measurements are provider-reported samples. Absolute used/remaining figures are estimates from synced allocation for single-node services, not OS free memory, filesystem free space, or a service quota guarantee.</p>
      {loading && !current ? <div className="flex min-h-32 items-center justify-center gap-2 text-sm text-muted-foreground"><RefreshCw className="size-4 animate-spin" /> Loading Aiven metrics…</div>
        : !current ? <div className="rounded-lg border p-8 text-center text-sm text-muted-foreground">No metrics loaded.</div>
        : current.metrics.length === 0 ? <div className="rounded-lg border p-8 text-center text-sm text-muted-foreground">Aiven returned no readable metrics for this time range. Try another period or check the service and account permissions.</div>
        : <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {METRICS.map(definition => <MetricCard key={definition.key} definition={definition}
            metric={readings.get(definition.key) ?? (definition.key === 'disk_iowrites' ? readings.get('disk_iowrite') : undefined)}
            service={service} period={period} now={now} staleFetch={staleFetch} />)}
        </div>}
    </div>
  );
}
