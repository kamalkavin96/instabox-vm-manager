export type EnvironmentKind = 'VARIABLE' | 'SECRET';
export type EnvironmentEntry = { kind: EnvironmentKind; key: string; value: string };
export const MAX_IMPORT_BYTES = 512 * 1024;
const MAX_DATA_BYTES = 256 * 1024;
const MAX_VALUE_BYTES = 16 * 1024;
const KEY = /^[A-Za-z_][A-Za-z0-9_]{0,127}$/;
const bytes = (text: string) => new TextEncoder().encode(text).length;

export function validateEnvironmentEntries(entries: EnvironmentEntry[]): EnvironmentEntry[] {
  if (!entries.length || entries.length > 100) throw new Error('Provide 1–100 entries.');
  const keys = new Set<string>();
  let total = 0;
  for (const entry of entries) {
    if (!KEY.test(entry.key) || (entry.kind !== 'VARIABLE' && entry.kind !== 'SECRET'))
      throw new Error('Use environment names containing letters, digits and underscores; start with a letter or underscore.');
    if (keys.has(entry.key)) throw new Error('Duplicate environment names are not allowed.');
    keys.add(entry.key);
    const size = bytes(entry.value);
    if (size > MAX_VALUE_BYTES || entry.value.includes('\0')) throw new Error('Values must be at most 16 KiB and cannot contain NUL.');
    total += size + entry.key.length;
  }
  if (total > MAX_DATA_BYTES || bytes(JSON.stringify({ entries })) > MAX_IMPORT_BYTES)
    throw new Error('Import is too large (256 KiB values / 512 KiB request).');
  return entries;
}

/** Keep the exact number spelling, including large integers and exponent notation. */
class JsonNumber {
  readonly text: string;
  constructor(text: string) { this.text = text; }
}

type JsonValue = string | boolean | JsonNumber | JsonValue[] | { [key: string]: JsonValue };
/** Restricted JSON parser: strings, booleans, numbers, arrays and objects; rejects null, duplicates and excessive nesting. */
function parseJson(raw: string): JsonValue {
  let i = 0;
  const fail = (): never => { throw new Error('Invalid JSON. Use valid JSON syntax, unique property names, and no null values.'); };
  const number = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/y;
  const ws = () => { while (/[ \t\r\n]/.test(raw[i] ?? '') && i < raw.length) i++; };
  function string(): string {
    if (raw[i] !== '"') return fail();
    const start = i++;
    while (i < raw.length) {
      const c = raw[i++];
      if (c === '\\') { i++; continue; }
      if (c === '"') {
        try { return JSON.parse(raw.slice(start, i)) as string; } catch { return fail(); }
      }
    }
    return fail();
  }
  function parse(depth: number): JsonValue {
    if (depth > 5) return fail();
    ws();
    if (raw[i] === '"') return string();
    if (raw.startsWith('true', i)) { i += 4; return true; }
    if (raw.startsWith('false', i)) { i += 5; return false; }
    number.lastIndex = i;
    const numeric = number.exec(raw);
    if (numeric) {
      i = number.lastIndex;
      return new JsonNumber(numeric[0]);
    }
    if (raw[i] === '{') {
      i++;
      const result: Record<string, JsonValue> = Object.create(null) as Record<string, JsonValue>;
      const keys = new Set<string>();
      ws();
      if (raw[i] === '}') { i++; return result; }
      while (i < raw.length) {
        ws(); const key = string(); ws();
        if (keys.has(key) || raw[i++] !== ':') return fail();
        keys.add(key);
        result[key] = parse(depth + 1);
        ws();
        const end = raw[i++];
        if (end === '}') return result;
        if (end !== ',') return fail();
      }
    } else if (raw[i] === '[') {
      i++;
      const result: JsonValue[] = [];
      ws();
      if (raw[i] === ']') { i++; return result; }
      while (i < raw.length) {
        result.push(parse(depth + 1)); ws();
        const end = raw[i++];
        if (end === ']') return result;
        if (end !== ',') return fail();
      }
    }
    return fail();
  }
  const result = parse(0);
  ws();
  if (i !== raw.length) return fail();
  return result;
}

function object(value: JsonValue | undefined): value is Record<string, JsonValue> {
  return value !== undefined && typeof value === 'object' && !Array.isArray(value) && !(value instanceof JsonNumber);
}
function environmentValue(value: JsonValue | undefined, target: EnvironmentKind): string {
  if (typeof value === 'string') return value;
  if (target === 'VARIABLE') {
    if (typeof value === 'boolean') return String(value);
    if (value instanceof JsonNumber) return value.text;
    throw new Error('JSON variable values must be strings, booleans or numbers.');
  }
  throw new Error('JSON secret values must be strings.');
}
function fromJson(raw: string, kind: EnvironmentKind): EnvironmentEntry[] {
  const root = parseJson(raw);
  const group = (value: JsonValue, target: EnvironmentKind): EnvironmentEntry[] => {
    if (Array.isArray(value)) return value.map(row => {
      if (!object(row) || Object.keys(row).length !== 2 || typeof row.key !== 'string' || !Object.prototype.hasOwnProperty.call(row, 'value'))
        throw new Error('JSON array items need a string key and a value field.');
      return { kind: target, key: row.key, value: environmentValue(row.value, target) };
    });
    if (!object(value)) throw new Error('Expected a JSON object or array.');
    return Object.entries(value).map(([key, item]) => {
      return { kind: target, key, value: environmentValue(item, target) };
    });
  };
  if (object(root) && (object(root.variables) || Array.isArray(root.variables) || object(root.secrets) || Array.isArray(root.secrets))) {
    if (Object.keys(root).some(key => key !== 'variables' && key !== 'secrets')) throw new Error('Grouped JSON accepts only variables and secrets.');
    return [
      ...(root.variables === undefined ? [] : group(root.variables, 'VARIABLE')),
      ...(root.secrets === undefined ? [] : group(root.secrets, 'SECRET')),
    ];
  }
  return group(root, kind);
}

/** dotenv subset: export, comments, empty values, multiline quoted values; never interpolates or executes. */
function fromEnv(raw: string, kind: EnvironmentKind): EnvironmentEntry[] {
  const entries: EnvironmentEntry[] = [];
  const lines = raw.replace(/\r\n?/g, '\n').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const startLine = i + 1;
    const fail = (): never => { throw new Error(`Invalid .env assignment at line ${startLine}.`); };
    const line = lines[i].trimStart();
    if (!line.trim() || line.startsWith('#')) continue;
    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)[ \t]*=[ \t]*(.*)$/.exec(line);
    if (!match) return fail();
    const key = match[1];
    let value = match[2];
    if (value.startsWith('"') || value.startsWith("'")) {
      const quote = value[0];
      let current = value.slice(1);
      let decoded = '';
      let closed = false;
      while (!closed) {
        for (let j = 0; j < current.length; j++) {
          const c = current[j];
          if (c === quote) {
            if (!/^\s*(?:#.*)?$/.test(current.slice(j + 1))) return fail();
            closed = true; break;
          }
          if (quote === '"' && c === '\\' && j + 1 < current.length) {
            const next = current[++j];
            decoded += ({ n: '\n', r: '\r', t: '\t', '"': '"', '\\': '\\' } as Record<string, string>)[next] ?? '\\' + next;
          } else decoded += c;
        }
        if (!closed) {
          if (++i >= lines.length) return fail();
          decoded += '\n';
          current = lines[i];
        }
      }
      value = decoded;
    } else {
      value = value.replace(/(?:^|[ \t]+)#.*$/, '').trimEnd();
    }
    entries.push({ kind, key, value });
  }
  return entries;
}

export function parseEnvironmentImport(text: string, format: 'json' | 'env', kind: EnvironmentKind): EnvironmentEntry[] {
  if (bytes(text) > MAX_IMPORT_BYTES) throw new Error('File exceeds 512 KiB.');
  const raw = text.replace(/^\uFEFF/, '');
  return validateEnvironmentEntries(format === 'json' ? fromJson(raw, kind) : fromEnv(raw, kind));
}
