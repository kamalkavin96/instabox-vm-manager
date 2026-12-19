import type { TargetScope, TerminalStatus } from '../types/terminal.types';

export const MAX_TERMINALS = 24;
export const MAX_INPUT_CHARS = 16_384;
export const MAX_SOCKET_BUFFER = 256 * 1024;

export const QUICK_COMMANDS = [
  { label: 'htop', command: 'htop' },
  { label: 'btop', command: 'btop' },
  { label: 'mc', command: 'mc' },
  { label: 'top', command: 'top' },
  { label: 'Disk', command: 'df -h' },
  { label: 'Memory', command: 'free -h' },
  { label: 'Uptime', command: 'uptime' },
  { label: 'Live logs', command: 'journalctl -f' },
  { label: 'Docker', command: 'docker ps -a' },
  { label: 'Ports', command: 'ss -tulnp' },
  { label: 'Failed services', command: 'systemctl --failed --no-pager' },
  { label: 'Clear', command: 'clear' },
] as const;

export function eligibleTargetIds(
  scope: TargetScope,
  openIds: readonly string[],
  selectedIds: readonly string[],
  focusedId: string | null,
  statuses: Readonly<Record<string, TerminalStatus>>,
): string[] {
  const selected = new Set(selectedIds);
  return [...new Set(openIds)].filter(
    (id) =>
      statuses[id] === 'connected' &&
      (scope === 'all' ||
        (scope === 'selected' && selected.has(id)) ||
        (scope === 'focused' && focusedId === id)),
  );
}

// Mirror normal user typing only. Never mirror mouse, device reports,
// escape sequences, bracketed paste or arbitrary control combinations.
export function canMirrorTyping(data: string): boolean {
  if (!data || data.length > MAX_INPUT_CHARS) return false;
  for (const ch of data) {
    const code = ch.codePointAt(0) ?? 0;
    if ((code < 32 && !['\r', '\n', '\t', '\b'].includes(ch)) ||
        (code >= 128 && code <= 159)) return false;
  }
  return true;
}

export function normalizeCommand(command: string): string {
  return command.replace(/\r\n|\n/g, '\r').replace(/\r+$/, '') + '\r';
}

export function parseWorkspaceIds(params: URLSearchParams): string[] {
  return [...new Set(params.getAll('vm').map((id) => id.trim()).filter(Boolean))]
    .slice(0, MAX_TERMINALS);
}

export function encodeBinaryInput(data: string): string {
  return btoa(data);
}
