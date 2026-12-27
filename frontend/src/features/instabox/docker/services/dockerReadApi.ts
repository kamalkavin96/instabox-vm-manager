import { authFetch } from '@/features/auth/api/authTransport';
import { API_BASE_URL } from '@/config/apiConfig';
import type { DockerManagementRequest, DockerManagementResult } from '../types/docker.types';

// Inspect and logs are kept in the dialog's local state, not Redux or persistence.
export async function readDockerManagement(
  { machineId, kind, action, body }: DockerManagementRequest,
  signal?: AbortSignal
): Promise<DockerManagementResult> {
  const response = await authFetch(
    `${API_BASE_URL}/instabox/machines/${encodeURIComponent(machineId)}/docker/management/${kind}/${action}`,
    {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      signal,
      cache: 'no-store',
    }
  );
  const data = await response.json().catch(() => null);
  if (!response.ok) throw { data, status: response.status };
  if (!data || typeof data !== 'object' || !('data' in data)) {
    throw new Error('Invalid Docker management response');
  }
  return data as DockerManagementResult;
}
