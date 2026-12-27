import { authFetch } from '@/features/auth/api/authTransport';
import { baseApi } from '@/store/api/baseApi';
import { API_BASE_URL } from '@/config/apiConfig';
import { isRecord } from './secretUtils';

export type Delivery = 'proxy' | 'env';
export interface SecretMetadata {
  id?: string | null;
  orgId?: string | null;
  name: string;
  delivery: string | null;
  hosts: string[];
  size: number | null;
  version: number | null;
  createdAt: string | null;
  updatedAt: string | null;
}
export interface DirectReference { secret: string; env?: string; file?: string }
export interface MachineSecrets {
  organizationId: string;
  metadata: Record<string, unknown>;
}
export interface Selection { secrets?: 'all' | string[]; directSecrets?: DirectReference[] }

const orgPath = (id: string) => 'instabox/organizations/' + encodeURIComponent(id) + '/secrets';
const machinePath = (id: string) => 'instabox/machines/' + encodeURIComponent(id) + '/secrets';

export const instaboxSecretsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getInstaboxOrgSecrets: builder.query<SecretMetadata[], string>({
      query: (id) => ({ url: orgPath(id), cache: 'no-store' }),
      keepUnusedDataFor: 0,
      providesTags: (_data, _err, id) => [{ type: 'Organization', id: 'secrets:' + id }],
    }),
    getInstaboxMachineSecrets: builder.query<MachineSecrets, string>({
      query: (id) => ({ url: machinePath(id), cache: 'no-store' }),
      keepUnusedDataFor: 0,
      providesTags: (_data, _err, id) => [{ type: 'Machine', id: 'secrets:' + id }],
    }),
  }),
  overrideExisting: false,
});
export const { useGetInstaboxOrgSecretsQuery, useGetInstaboxMachineSecretsQuery } = instaboxSecretsApi;

// Values must never go through Redux mutation arguments, DevTools or the query cache.
async function write<T>(path: string, method: string, body?: unknown): Promise<T | undefined> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 65000);
  try {
    const response = await authFetch(API_BASE_URL + '/' + path, {
      method,
      cache: 'no-store',
      credentials: 'same-origin',
      headers: body === undefined ? { Accept: 'application/json' } :
        { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) {
      let message = 'Secrets request failed (' + response.status + ').';
      if (response.headers.get('content-type')?.includes('application/json')) {
        const error: unknown = await response.json().catch(() => null);
        if (isRecord(error) && typeof error.message === 'string') message = error.message;
      }
      throw new Error(message);
    }
    if (response.status === 204) return undefined;
    return await response.json() as T;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError')
      throw new Error('Request timed out. Refresh metadata before retrying a write.');
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}

export const saveSecret = (org: string, name: string, body: { delivery: Delivery; hosts: string[]; value: string }) =>
  write<void>(orgPath(org) + '/' + encodeURIComponent(name), 'PUT', body);
export const importSecrets = (org: string, body: { delivery: Delivery; hosts: string[]; values: Record<string, string> }) =>
  write<void>(orgPath(org) + '/import', 'POST', body);
export const removeSecret = (org: string, name: string) =>
  write<void>(orgPath(org) + '/' + encodeURIComponent(name), 'DELETE');
export const selectMachineSecrets = (id: string, body: Selection) =>
  write<MachineSecrets>(machinePath(id), 'PATCH', body);
export const refreshMachineSecrets = (id: string) =>
  write<MachineSecrets>(machinePath(id), 'POST');

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (isRecord(error) && isRecord(error.data) && typeof error.data.message === 'string') return error.data.message;
  if (isRecord(error) && typeof error.status !== 'undefined') return 'Unable to load Secrets (' + String(error.status) + ').';
  return 'Unable to complete the Secrets request.';
}
