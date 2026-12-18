export type TerminalMode = 'web' | 'raw' | 'json-lower' | 'json-upper';
export interface TerminalConfig { mode: TerminalMode; url: string }
const modes: TerminalMode[] = ['web','raw','json-lower','json-upper'];
export function isTerminalMode(value: unknown): value is TerminalMode {
  return modes.includes(value as TerminalMode);
}

/** Persist only the server address. Authentication belongs to the terminal service. */
export function normalizeTerminalUrl(value: string, mode: TerminalMode, pageOrigin: string): string {
  let url: URL;
  try { url = new URL(value.trim()); }
  catch { throw new Error('Enter a complete URL including https:// or wss://.'); }
  const page = new URL(pageOrigin);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  const secure = mode === 'web' ? 'https:' : 'wss:';
  const insecure = mode === 'web' ? 'http:' : 'ws:';
  if (url.protocol !== secure && !(url.protocol === insecure && local && page.protocol === 'http:')) {
    throw new Error(mode === 'web' ? 'Use an HTTPS URL (HTTP is allowed only for local development).' : 'Use a WSS URL (WS is allowed only for local development).');
  }
  if (url.username || url.password || url.search || url.hash) throw new Error('Do not save credentials, query parameters or fragments in the terminal URL.');
  if (mode === 'web' && url.origin === page.origin) throw new Error('Use the separate FastTerm server origin, not the Cloud Manager origin.');
  return url.toString();
}

export function terminalStorageKey(accountId: string, owner: string, name: string): string {
  return 'cloud-manager:huggingface:terminal:v1:' + JSON.stringify([accountId, owner, name]);
}

export function readTerminalConfig(storageKey: string): TerminalConfig | null {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as TerminalConfig | null;
    if (!value || !isTerminalMode(value.mode) || typeof value.url !== 'string') return null;
    return { mode: value.mode, url: normalizeTerminalUrl(value.url, value.mode, window.location.origin) };
  } catch { return null; }
}

export function inputFrame(mode: TerminalMode, data: string): string {
  if (mode === 'raw') return data;
  return JSON.stringify({ type: mode === 'json-upper' ? 'INPUT' : 'input', data });
}
export function resizeFrame(mode: TerminalMode, cols: number, rows: number, width: number, height: number): string | null {
  if (mode === 'raw' || mode === 'web') return null;
  return JSON.stringify({ type: mode === 'json-upper' ? 'RESIZE' : 'resize', cols, rows, width, height });
}
export function decodeFrame(mode: TerminalMode, value: string): { type: 'output' | 'error' | 'ignored'; data: string } {
  if (mode === 'raw') return { type: 'output', data: value };
  try {
    const message = JSON.parse(value);
    const type = typeof message?.type === 'string' ? message.type.toLowerCase() : '';
    if (['output','stdout','stderr','data'].includes(type) && typeof message.data === 'string') return { type: 'output', data: message.data };
    if (type === 'error') return { type: 'error', data: typeof message.message === 'string' ? message.message : typeof message.data === 'string' ? message.data : 'Remote terminal error' };
    return { type: 'ignored', data: '' };
  } catch {
    // Some services send raw PTY output alongside JSON control messages.
    return { type: 'output', data: value };
  }
}
