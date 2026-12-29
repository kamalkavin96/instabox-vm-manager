import type { Machine } from '../machines/types/machine.types';
import type { Organization } from '../organizations/types/organization.types';

export function machineDetailPath(id?: string | null): string | undefined {
  if (!id?.trim() || id === '.' || id === '..') return undefined;
  try {
    return `/instabox/machines/${encodeURIComponent(id)}`;
  } catch {
    return undefined;
  }
}

export function organizationDetailPath(id?: number | null): string | undefined {
  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0
    ? `/instabox/organizations/${id}`
    : undefined;
}

// Provider IDs take priority. Older records may instead contain the local ID.
export function resolveOrganization(rows?: Organization[], id?: string | null): Organization | undefined {
  if (!id || !Array.isArray(rows)) return undefined;
  const providerMatches = rows.filter(row => row.organizationId === id);
  if (providerMatches.length) return providerMatches.length === 1 ? providerMatches[0] : undefined;
  const localMatches = rows.filter(row => String(row.id) === id);
  return localMatches.length === 1 ? localMatches[0] : undefined;
}

export function resolveMachine(rows?: Machine[], id?: string | null): Machine | undefined {
  if (!id || !Array.isArray(rows)) return undefined;
  return rows.find(row => row.machineId === id);
}
