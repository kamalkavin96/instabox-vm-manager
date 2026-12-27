import { authFetch } from '@/features/auth/api/authTransport';
import { API_BASE_URL } from '@/config/apiConfig';

export type DockerFileKind = 'containers' | 'volumes';
export interface DockerFileTarget { machineId: string; kind: DockerFileKind; id: string }
export interface DockerFileEntry { name: string; type: 'dir' | 'file' | 'link' | 'other'; size: number; modifiedEpochSeconds: number; mode: string }
export interface DockerFileListing { path: string; entries: DockerFileEntry[]; truncated: boolean }
export interface DockerMetric { id: string; name: string; cpuPercent: number | null; memoryPercent: number | null; memory: string; networkIo: string; blockIo: string; pids: string }
export interface DockerMetrics { sampledAt: string; samples: DockerMetric[] }

const root = (machine: string) => `${API_BASE_URL}/instabox/machines/${encodeURIComponent(machine)}/docker/workspace`;
function url(machine: string, sub: string, params?: Record<string, string>) {
  return root(machine) + sub + (params ? '?' + new URLSearchParams(params).toString() : '');
}
async function request(input: string, options?: RequestInit) {
  const response = await authFetch(input, { credentials: 'same-origin', cache: 'no-store', ...options });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw { status: response.status, data: data ?? { message: 'Docker workspace returned HTTP ' + response.status } };
  }
  return response;
}
export async function getDockerMetrics(machine: string, signal?: AbortSignal): Promise<DockerMetrics> {
  const value = await (await request(url(machine, '/stats'), { signal })).json() as DockerMetrics;
  if (!Array.isArray(value.samples) || !value.sampledAt) throw new Error('Invalid Docker metrics response.');
  return value;
}
export async function getDockerDetails(machine: string, kind: string, id: string, signal?: AbortSignal): Promise<Record<string, unknown>> {
  return (await request(url(machine, '/details', { kind, id }), { signal })).json();
}
function fileUrl(target: DockerFileTarget, sub: string, path?: string, other?: Record<string,string>) {
  return url(target.machineId, '/files' + sub, { kind: target.kind, id: target.id, ...(path === undefined ? {} : { path }), ...other });
}
export async function listDockerFiles(target: DockerFileTarget, path: string, signal?: AbortSignal): Promise<DockerFileListing> {
  return (await request(fileUrl(target, '', path), { signal })).json();
}
export async function readDockerFile(target: DockerFileTarget, path: string, preview = false, signal?: AbortSignal): Promise<ArrayBuffer> {
  return (await request(fileUrl(target, '/content', path, { preview: String(preview) }), { signal })).arrayBuffer();
}
export async function writeDockerFile(target: DockerFileTarget, path: string, content: Blob, overwrite = false) {
  if (content.size > 8 * 1024 * 1024) throw new Error('Upload limited to 8 MiB.');
  await request(fileUrl(target, '/content', path, { overwrite: String(overwrite) }), {
    method: 'PUT', headers: { 'Content-Type': 'application/octet-stream' }, body: content,
  });
}
export async function operateDockerFile(target: DockerFileTarget, body: { action: 'mkdir' | 'rename' | 'delete'; path: string; destination?: string; confirmed?: boolean }) {
  await request(fileUrl(target, '/operation'), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
}
