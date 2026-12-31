import type { ResourceKind } from '../types/aivenManagedResource.types';

export function resourceKinds(serviceType: string): ResourceKind[] {
  switch (serviceType.trim().toLowerCase()) {
    case 'pg':
    case 'mysql': return ['databases', 'users'];
    case 'kafka': return ['topics', 'users'];
    case 'opensearch': return ['indexes', 'users'];
    case 'redis':
    case 'valkey': return ['users'];
    default: return [];
  }
}

export function resourcePath(id: string, kind: ResourceKind): string {
  return 'aiven/services/' + encodeURIComponent(id) + '/resources/' + kind;
}

export function isValidCreateName(kind: ResourceKind, name: string): boolean {
  if (name.toLowerCase().startsWith('aiven') || name.toLowerCase().startsWith('avn')) return false;
  const n = name.toLowerCase();
  switch (kind) {
    case 'databases': return /^[A-Za-z0-9_][A-Za-z0-9_-]{0,39}$/.test(name)
      && !['defaultdb', 'postgres', 'template0', 'template1', 'mysql', 'sys', 'information_schema', 'performance_schema'].includes(n)
      && !n.startsWith('pg_');
    case 'topics': return /^[A-Za-z0-9._-]{1,249}$/.test(name)
      && !n.startsWith('_') && !n.startsWith('.') && !n.startsWith('connect-') && !n.startsWith('connect_') && n !== 'schemas';
    case 'users': return /^[A-Za-z0-9_][A-Za-z0-9_-]{0,63}$/.test(name)
      && !['default', 'root', 'postgres', 'admin'].includes(n) && !n.startsWith('pg_') && !n.startsWith('mysql');
    case 'indexes': return false;
  }
}

export function validInteger(value: string, max: number): boolean {
  return /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) >= 1 && Number(value) <= max;
}

export function formatResourceValue(key: string, value?: string): string {
  if (value == null || value === '') return '—';
  if (key === 'size') {
    const bytes = Number(value);
    if (Number.isFinite(bytes) && bytes >= 0) {
      const units = ['B', 'KB', 'MB', 'GB', 'TB'];
      const exponent = bytes === 0 ? 0 : Math.max(0, Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024))));
      return (bytes / 1024 ** exponent).toLocaleString(undefined, { maximumFractionDigits: 1 }) + ' ' + units[exponent];
    }
  }
  return value;
}
