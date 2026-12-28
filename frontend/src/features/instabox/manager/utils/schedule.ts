import type { CycleMachine, JobConfigField, JobConfigValue } from '../types/manager.types';

export const MAX_DURATION_MINUTES = 10080;

export function parseDuration(hours: string, minutes: string): number | null {
  if (!/^\d+$/.test(hours) || !/^\d+$/.test(minutes)) return null;
  const h = Number(hours), m = Number(minutes);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 168 || m < 0 || m > 59) return null;
  const total = h * 60 + m;
  return total >= 1 && total <= MAX_DURATION_MINUTES ? total : null;
}

export function splitDuration(total: number) {
  return { hours: String(Math.floor(total / 60)), minutes: String(total % 60) };
}

export function formatTime(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium' }).format(date);
}

export function phaseLabel(row: CycleMachine, jobEnabled: boolean): string {
  if (row.phase === 'REVIEW') return 'Needs review';
  if (!row.enabled || !jobEnabled) return 'Disabled';
  switch (row.phase) {
    case 'IDLE': return row.nextSuspendAt ? 'Suspend scheduled' : 'Waiting for VM';
    case 'SUSPEND_INTENT': return 'Submitting suspend';
    case 'VERIFY_SUSPEND': return 'Verifying suspend';
    case 'WAIT_RESUME': return 'Resume scheduled';
    case 'RESUME_INTENT': return 'Submitting resume';
    case 'VERIFY_RESUME': return 'Verifying resume';
  }
}

export function nextAction(row: CycleMachine, jobEnabled: boolean): string {
  if (!jobEnabled || !row.enabled || row.phase === 'REVIEW') return '—';
  if (row.nextResumeAt) return 'Resume · ' + formatTime(row.nextResumeAt);
  if (row.nextSuspendAt) return 'Suspend · ' + formatTime(row.nextSuspendAt);
  return row.nextCheckAt ? 'Check · ' + formatTime(row.nextCheckAt) : '—';
}

export const MAX_DURATION_SECONDS = 604800;
export function parseSecondsDuration(hours: string, minutes: string, seconds: string): number | null {
  if (![hours, minutes, seconds].every(value => /^\d+$/.test(value))) return null;
  const [h, m, s] = [hours, minutes, seconds].map(Number);
  if (h > 168 || m > 59 || s > 59) return null;
  const total = h * 3600 + m * 60 + s;
  return total >= 1 && total <= MAX_DURATION_SECONDS ? total : null;
}

export function splitSecondsDuration(total: number) {
  return { hours: String(Math.floor(total / 3600)), minutes: String(Math.floor(total / 60) % 60), seconds: String(total % 60) };
}

export type DurationDraft = { hours: string; minutes: string; seconds: string };
export type DraftValue = string | boolean | DurationDraft;
export type ConfigDraft = Record<string, DraftValue>;

export function initialConfigDraft(fields: JobConfigField[], config: Record<string, unknown>): ConfigDraft {
  return Object.fromEntries(fields.map(field => {
    const value = config[field.key];
    let draft: DraftValue;
    switch (field.type) {
      case 'DURATION_MINUTES': draft = { ...splitDuration(typeof value === 'number' ? value : 0), seconds: '0' }; break;
      case 'DURATION_SECONDS': draft = splitSecondsDuration(typeof value === 'number' ? value : 0); break;
      case 'BOOLEAN': draft = value === true; break;
      default: draft = typeof value === 'string' || typeof value === 'number' ? String(value) : '';
    }
    return [field.key, draft];
  }));
}

export function serializeConfig(fields: JobConfigField[], draft: ConfigDraft): Record<string, JobConfigValue> | null {
  const entries: [string, JobConfigValue][] = [];
  for (const field of fields) {
    const raw = draft[field.key];
    let value: JobConfigValue | null = null;
    switch (field.type) {
      case 'TEXT':
        if (typeof raw === 'string' && !/[\u0000-\u001f\u007f-\u009f]/.test(raw)) value = raw.trim();
        break;
      case 'INTEGER':
        if (typeof raw === 'string' && /^-?\d+$/.test(raw) && Number.isSafeInteger(Number(raw))) value = Number(raw);
        break;
      case 'BOOLEAN':
        if (typeof raw === 'boolean') value = raw;
        break;
      case 'DURATION_MINUTES':
      case 'DURATION_SECONDS':
        if (raw && typeof raw === 'object') value = field.type === 'DURATION_MINUTES'
          ? parseDuration(raw.hours, raw.minutes)
          : parseSecondsDuration(raw.hours, raw.minutes, raw.seconds);
        break;
      default: return null;
    }
    if (value === null) return null;
    const size = typeof value === 'string' ? value.length : typeof value === 'number' ? value : null;
    if (size !== null && ((field.min !== null && size < field.min) || (field.max !== null && size > field.max))) return null;
    entries.push([field.key, value]);
  }
  return Object.fromEntries(entries);
}
