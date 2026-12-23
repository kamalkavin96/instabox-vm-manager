import type { DirectReference, Delivery } from './secretsApi';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export const SECRET_NAME = /^[A-Za-z_][A-Za-z0-9_]{0,127}$/;
export const dateText = (value: string | null | undefined) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
};

export function parseHosts(input: string, delivery: Delivery, allowAll: boolean): string[] {
  if (delivery === 'env') return [];
  const hosts = [...new Set(input.split(/[\s,]+/).filter(Boolean).map((s) => s.toLowerCase()))];
  const hostname = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/;
  if (!hosts.length || hosts.length > 32 || hosts.some((h) => h !== '*' && (h.length > 253 || !hostname.test(h))))
    throw new Error('Enter 1–32 exact hostnames, without schemes, ports or partial wildcards.');
  if (hosts.includes('*') && !allowAll) throw new Error('Confirm the unrestricted host scope.');
  return hosts;
}

export function validateValue(value: string, delivery: Delivery) {
  if (new TextEncoder().encode(value).length > 65536 || value.includes('\0'))
    throw new Error('Each value must be at most 64 KiB with no NUL characters.');
  if (delivery === 'proxy' && /[\r\n]/.test(value))
    throw new Error('Proxy values cannot contain line breaks. Use direct delivery for multiline values.');
}

/** Deliberately literal .env subset; no shell evaluation, variable expansion or inline comments. */
export function parseImport(input: string): Record<string, string> {
  const values: Record<string, string> = Object.create(null) as Record<string, string>;
  const add = (name: string, value: unknown) => {
    if (!SECRET_NAME.test(name) || typeof value !== 'string') throw new Error('Every entry needs a valid name and a text value.');
    if (Object.prototype.hasOwnProperty.call(values, name)) throw new Error('Duplicate secret name in import.');
    values[name] = value;
  };
  if (input.trimStart().startsWith('{')) {
    let json: unknown;
    try { json = JSON.parse(input); } catch { throw new Error('Invalid JSON map.'); }
    if (!isRecord(json)) throw new Error('Use a JSON object with string values.');
    for (const [key, value] of Object.entries(json)) add(key, value);
  } else {
    input.split(/\r?\n/).forEach((line, index) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) return;
      const match = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]{0,127})\s*=(.*)$/.exec(line);
      if (!match) throw new Error('Invalid assignment on line ' + (index + 1) + '. Use NAME=value.');
      let value = match[2] ?? '';
      const quoted = value.trim();
      if (quoted.startsWith('"') || quoted.startsWith("'")) {
        const quote = quoted[0];
        if (quoted.length < 2 || !quoted.endsWith(quote)) throw new Error('Unclosed quote on line ' + (index + 1) + '.');
        // Remove only matching outer quotes; content stays literal.
        value = quoted.slice(1, -1);
      }
      add(match[1] ?? '', value);
    });
  }
  const entries = Object.entries(values);
  if (!entries.length || entries.length > 100) throw new Error('Import 1–100 entries at a time.');
  const bytes = entries.reduce((sum, [key, value]) => sum + new TextEncoder().encode(key + value).length, 0);
  if (bytes > 2 * 1024 * 1024) throw new Error('Import exceeds the 2 MiB limit.');
  return values;
}

function source(metadata: Record<string, unknown>): Record<string, unknown> {
  return isRecord(metadata.selection) ? metadata.selection : metadata;
}
function strings(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const names = value.map((v: unknown) => typeof v === 'string' ? v :
    isRecord(v) && typeof v.name === 'string' ? v.name : undefined);
  return names.every((v): v is string => typeof v === 'string' && SECRET_NAME.test(v)) ? names : undefined;
}

/** Interpret documented request-compatible forms; unknown responses must not become empty selections. */
export function proxySelection(metadata: Record<string, unknown>): { mode: 'all' | 'none' | 'selected'; names: string[] } | undefined {
  const selection = source(metadata);
  const mode = selection.mode ?? metadata.secretsMode ?? metadata.secretSelectionMode ??
    (typeof metadata.selection === 'string' ? metadata.selection : undefined);
  if (mode === 'all') return { mode: 'all', names: [] };
  if (mode === 'none') return { mode: 'none', names: [] };
  const raw = selection.secrets ?? metadata.secrets;
  if (raw === 'all') return { mode: 'all', names: [] };
  if (raw === 'none') return { mode: 'none', names: [] };
  const names = strings(raw);
  if (names) return { mode: names.length ? 'selected' : 'none', names };
  if (isRecord(raw)) {
    if (raw.mode === 'all') return { mode: 'all', names: [] };
    if (raw.mode === 'none') return { mode: 'none', names: [] };
    const list = strings(raw.names);
    if (raw.mode === 'selected' && list) return { mode: list.length ? 'selected' : 'none', names: list };
  }
  return undefined;
}

export function directSelection(metadata: Record<string, unknown>): DirectReference[] | undefined {
  const selection = source(metadata);
  const raw = selection.directSecrets ?? metadata.directSecrets;
  if (Array.isArray(raw)) {
    const result: DirectReference[] = [];
    for (const item of raw) {
      if (!isRecord(item) || typeof item.secret !== 'string' || !SECRET_NAME.test(item.secret)) return undefined;
      if (typeof item.env !== 'string' && typeof item.file !== 'string') return undefined;
      result.push({ secret: item.secret, ...(typeof item.env === 'string' ? { env: item.env } : {}),
        ...(typeof item.file === 'string' ? { file: item.file } : {}) });
    }
    return result;
  }
  const env = strings(selection.envSecrets ?? metadata.envSecrets);
  return env ? env.map((name) => ({ secret: name, env: name })) : undefined;
}
