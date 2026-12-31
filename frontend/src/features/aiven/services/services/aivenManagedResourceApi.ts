import { API_BASE_URL } from '@/config/apiConfig';
import { authFetch } from '@/features/auth/api/authTransport';
import type { ManagedResource, ResourceKind, ResourceCreateRequest, ResourceDeleteRequest } from '../types/aivenManagedResource.types';
import { resourcePath } from '../utils/managedResources.utils';

async function call<T>(path: string, signal?: AbortSignal, body?: object): Promise<T> {
  const response = await authFetch(API_BASE_URL + '/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    signal,
  });
  if (!response.ok) {
    const messages: Record<number, string> = {
      400: 'Invalid or protected resource, or invalid configuration. Check the name and refresh the list.',
      401: 'Your session has expired. Sign in again.',
      403: 'You do not have permission to manage this resource.',
      404: 'Service or resource is no longer available. Synchronize and try again.',
      409: 'A resource already exists, an account is missing, or another Aiven operation is running.',
      429: 'Too many requests. Wait briefly and refresh.',
      502: 'Aiven rejected the request. Check service availability, account permissions, and plan limits.',
      503: 'Aiven is temporarily unavailable or rate limited. Wait and refresh.',
    };
    throw new Error(messages[response.status] ?? 'Request failed (HTTP ' + response.status + ').');
  }
  return await response.json() as T;
}

export async function listManagedResources(id: string, kind: ResourceKind, signal: AbortSignal): Promise<ManagedResource[]> {
  const rows = await call<ManagedResource[]>(resourcePath(id, kind), signal);
  if (!Array.isArray(rows)) throw new Error('Invalid resource list received.');
  return rows;
}

export async function createManagedResource(id: string, kind: ResourceKind, body: ResourceCreateRequest): Promise<void> {
  await call<{ status: string }>(resourcePath(id, kind), undefined, body);
}

export async function deleteManagedResource(id: string, kind: ResourceKind, body: ResourceDeleteRequest): Promise<void> {
  await call<{ status: string }>(resourcePath(id, kind) + '/delete', undefined, body);
}
