import { configureAuthenticatedAxios } from '@/features/auth/api/authTransport';
import axios from 'axios';
import type { LibraryDraft, LibraryItem } from '../types/library.types';

const base = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');
const client = configureAuthenticatedAxios(axios.create({baseURL: base + '/instabox/ssh-library', withCredentials: true, timeout: 20000}));

export const workspaceLibraryApi = {
  async load(signal?: AbortSignal): Promise<LibraryItem[]> {
    try { await client.post('/initialize', null, {signal}); }
    catch (error) {
      if (!axios.isAxiosError(error) || error.response?.status !== 409) throw error;
    }
    const response = await client.get<LibraryItem[]>('', {signal});
    return response.data;
  },
  async save(draft: LibraryDraft, id?: string): Promise<LibraryItem> {
    const {kind,name,category,icon,description,version,mode,content,pinned,steps,revision}=draft;
    const payload={kind,name,category,icon,description,version,mode,content,pinned,steps,revision};
    const response = id ? await client.put<LibraryItem>(encodeURIComponent(id),payload) :
      await client.post<LibraryItem>('', payload);
    return response.data;
  },
  async remove(id: string, revision: number): Promise<void> {
    await client.delete(encodeURIComponent(id),{params:{revision}});
  },
};

export function libraryError(e: unknown): string {
  if (axios.isAxiosError(e)) {
    if (e.response?.status === 401) return 'Sign in to access your saved library.';
    if (e.response?.status === 403) return 'Library access denied. Check application security and CSRF configuration.';
    if (e.response?.status === 409) return 'Item changed or initialization conflicted. Refresh the library and retry.';
    const message = e.response?.data?.message || e.response?.data?.detail;
    if (typeof message === 'string') return message;
    return e.response?.status ? 'Library request failed (' + e.response.status + ')' : 'Could not reach the library API.';
  }
  return e instanceof Error ? e.message : 'Library request failed.';
}
