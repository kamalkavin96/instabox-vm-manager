import JobSchedulerHeartbeatIndicator from './JobSchedulerHeartbeatIndicator';
import { useId, useState } from 'react';
import { Clock3, Settings2, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import type { JobCatalogEntry, JobConfigField, JobConfigRequest } from '../types/manager.types';
import { formatTime, initialConfigDraft, serializeConfig } from '../utils/schedule';
import type { DraftValue, DurationDraft } from '../utils/schedule';

interface Props {
  entry: JobCatalogEntry;
  saving: boolean;
  onSave: (request: JobConfigRequest) => void;
}

function ConfigField({ field, value, disabled, onChange }: Readonly<{
  field: JobConfigField; value: DraftValue; disabled: boolean; onChange: (value: DraftValue) => void;
}>) {
  const id = useId();
  if (field.type === 'DURATION_MINUTES' || field.type === 'DURATION_SECONDS') {
    const current = typeof value === 'object' ? value : { hours: '0', minutes: '0', seconds: '0' };
    const units: (keyof DurationDraft)[] = field.type === 'DURATION_SECONDS' ? ['hours', 'minutes', 'seconds'] : ['hours', 'minutes'];
    return <fieldset className="min-w-0 rounded-md border p-3">
      <legend className="px-1 text-xs font-medium">{field.label}</legend>
      <div className="flex gap-2">
        {units.map(unit => <label key={unit} className="flex min-w-0 flex-1 flex-col gap-1 text-[11px] capitalize text-muted-foreground">
          {unit}
          <Input type="number" min={0} max={unit === 'hours' ? 168 : 59} step={1} disabled={disabled}
            value={current[unit]} onChange={event => onChange({ ...current, [unit]: event.target.value })} className="h-8 tabular-nums" />
        </label>)}
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">{field.description}{field.type === 'DURATION_SECONDS' && ' Minimum: 1 second.'}</p>
    </fieldset>;
  }
  return <div className="min-w-0 rounded-md border p-3 space-y-2">
    <label htmlFor={id} className="block text-xs font-medium">{field.label}</label>
    {field.type === 'BOOLEAN' ? <Switch id={id} checked={value === true} onCheckedChange={onChange} disabled={disabled} /> :
      <Input id={id} type={field.type === 'INTEGER' ? 'number' : 'text'}
        min={field.type === 'INTEGER' ? field.min ?? undefined : undefined}
        max={field.type === 'INTEGER' ? field.max ?? undefined : undefined}
        maxLength={field.type === 'TEXT' ? field.max ?? undefined : undefined}
        step={field.type === 'INTEGER' ? 1 : undefined} value={typeof value === 'string' ? value : ''}
        onChange={event => onChange(event.target.value)} disabled={disabled} className="h-8" />}
    <p className="text-[11px] text-muted-foreground">{field.description}</p>
  </div>;
}

/** Renders any registered job's declared public configuration; target panels are separate. */
export default function JobConfigurationPanel({ entry, saving, onSave }: Readonly<Props>) {
  const { job, fields } = entry;
  const [enabled, setEnabled] = useState(job.enabled);
  const [draft, setDraft] = useState(() => initialConfigDraft(fields, job.config));
  const config = serializeConfig(fields, draft);
  const dirty = enabled !== job.enabled || (config !== null && fields.some(field => config[field.key] !== job.config[field.key]));
  const workerActive = !!job.workerName && ['RUNNING', 'WAITING', 'BACKOFF'].includes(job.status);
  const disabled = saving || !entry.configurable;

  return <section className="rounded-md border bg-card min-w-0">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b p-3">
      <div className="flex items-start gap-2 min-w-0">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
          <Settings2 className="size-4"/>
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold break-words">{entry.name}</h2>
          <p className="text-[11px] text-muted-foreground">{entry.description}</p>
        </div>
      </div>
      <label className="flex items-center gap-2 text-xs">
        <span>Enable job</span><Switch checked={enabled} disabled={disabled} onCheckedChange={setEnabled} aria-label="Enable job" />
      </label>
    </div>
    <div className="grid gap-3 p-3 xl:grid-cols-[minmax(0,1fr)_minmax(185px,245px)]">
      <div className="grid gap-2 sm:grid-cols-2 content-start">
        {fields.map(field => <div key={field.key} className={cn('min-w-0', field.key === 'displayName' && 'sm:col-span-2')}>
          <ConfigField field={field} value={draft[field.key]} disabled={disabled}
            onChange={value => setDraft(previous => ({ ...previous, [field.key]: value }))} />
        </div>)}
        {!entry.configurable && <p className="text-xs text-muted-foreground">This job has no registered configuration editor.</p>}
      </div>
      <div className="rounded-md border bg-muted/20 p-3 space-y-2 text-xs min-w-0">
        <div className="flex justify-between gap-2 items-center">
          <span className="flex items-center gap-1.5 font-medium"><Zap className="size-3.5"/> Worker</span>
          <span className={cn('font-medium', workerActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground')}>{job.status}</span>
        </div>
        <div className="text-[11px] text-muted-foreground break-all">{job.workerName ?? 'No active provider worker'}</div>
        <div className="flex justify-between gap-2"><span className="text-muted-foreground">Heartbeat</span><span className="text-right">{formatTime(job.heartbeatAt)}</span></div>
        <JobSchedulerHeartbeatIndicator />
        <div className="flex justify-between gap-2"><span className="text-muted-foreground">Next check</span><span className="text-right">{formatTime(job.nextRunAt)}</span></div>
        <div className="flex justify-between gap-2"><span className="text-muted-foreground">Last finished</span><span className="text-right">{formatTime(job.lastFinishedAt)}</span></div>
        <div className="flex justify-between gap-2"><span className="text-muted-foreground">Runs / processed</span><span className="tabular-nums">{job.runCount} / {job.lastProcessedCount}</span></div>
        {job.lastError && <p className="text-destructive break-words">{job.lastError}</p>}
      </div>
    </div>
    {entry.configurable && <div className="flex flex-wrap items-center justify-between gap-2 border-t p-3">
      <p className="text-xs text-muted-foreground flex items-start gap-1.5 max-w-xl">
        <Clock3 className="size-3.5 shrink-0 mt-0.5"/>
        {config === null ? 'Enter valid values for all configuration fields.' : entry.targetPanel === 'instabox-vm-cycle'
          ? 'Enabling may suspend overdue opted-in VMs immediately. Disabling stops new requests, but does not automatically resume a suspended VM.'
          : 'Changes take effect after saving.'}
      </p>
      <Button type="button" size="sm" disabled={disabled || !dirty || config === null}
        onClick={() => { if (config !== null) onSave({ jobKey: job.jobKey, enabled, config, configRevision: job.configRevision }); }}>
        {saving ? 'Saving…' : 'Save configuration'}
      </Button>
    </div>}
  </section>;
}
