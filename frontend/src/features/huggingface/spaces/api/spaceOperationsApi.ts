import { authFetch, backendUrl } from '@/features/auth/api/authTransport';
import type { HuggingFaceSpaceIdentifier } from '../types/space.types';
import type { EnvironmentEntry } from '../utils/spaceEnvironmentImport';

export type SpaceEnvironment = {
  variables: { key: string; value: string }[];
  secrets: { key: string }[];
};
export type EnvironmentResult = {
  kind: EnvironmentEntry['kind']; key: string;
  status: 'APPLIED' | 'FAILED' | 'UNKNOWN' | 'NOT_ATTEMPTED'; message: string;
};
export type SpaceLogType = 'build' | 'run';

function base(id: HuggingFaceSpaceIdentifier) {
  return '/api/v1/huggingface/spaces/account/' + [id.accountId, id.owner, id.spaceName].map(encodeURIComponent).join('/');
}

export class SpaceOperationError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'SpaceOperationError';
    this.status = status;
  }
}
function statusMessage(status: number) {
  if (status === 401) return 'Your session has expired. Sign in again.';
  if (status === 403) return 'Access denied. Check your Hugging Face token permissions.';
  if (status === 404) return 'Space or provider resource not found.';
  if (status === 409) return 'Another environment update is in progress. Try again shortly.';
  if (status === 413) return 'The import exceeds the allowed size.';
  if (status === 429) return 'Rate limit or connection limit reached. Try again later.';
  if (status === 400) return 'The request was rejected. Check the environment names and values.';
  return 'Hugging Face operation unavailable. Try again.';
}
function check(response: Response) {
  if (!response.ok) throw new SpaceOperationError(response.status, statusMessage(response.status));
}
export async function getSpaceEnvironment(id: HuggingFaceSpaceIdentifier, signal: AbortSignal): Promise<SpaceEnvironment> {
  const response = await authFetch(backendUrl(base(id) + '/environment'), {
    signal, cache: 'no-store', headers: { Accept: 'application/json' },
  });
  check(response);
  return await response.json() as SpaceEnvironment;
}
export async function saveSpaceEnvironment(id: HuggingFaceSpaceIdentifier, entries: EnvironmentEntry[], signal: AbortSignal): Promise<EnvironmentResult[]> {
  const response = await authFetch(backendUrl(base(id) + '/environment/bulk'), {
    method: 'POST', signal, cache: 'no-store',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ entries }),
  });
  check(response);
  const payload = await response.json() as { results: EnvironmentResult[] };
  return payload.results;
}
export async function openSpaceLogs(id: HuggingFaceSpaceIdentifier, type: SpaceLogType, tail: number, signal: AbortSignal): Promise<Response> {
  const response = await authFetch(backendUrl(base(id) + '/logs/' + type + '?tail=' + tail), {
    signal, cache: 'no-store', headers: { Accept: 'text/event-stream' },
  });
  check(response);
  if (!response.body || !response.headers.get('content-type')?.includes('text/event-stream'))
    throw new SpaceOperationError(502, 'Unexpected log response.');
  return response;
}
