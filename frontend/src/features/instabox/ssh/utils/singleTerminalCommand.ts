/** An identity is valid only for one live WebSocket session, not just a VM ID. */
export interface SingleTerminalCommandSession {
  readonly machineId: string;
  sendText(data: string): boolean;
  focus(): void;
}

export type SingleTerminalDispatchResult = 'queued' | 'session-changed' | 'not-sent';

/** Never queue to a new connection or another VM after a confirmation was opened. */
export function dispatchConfirmedCommand(
  expected: SingleTerminalCommandSession,
  current: SingleTerminalCommandSession | null,
  machineId: string,
  text: string,
): SingleTerminalDispatchResult {
  if (!current || current !== expected || current.machineId !== machineId)
    return 'session-changed';
  if (!text) return 'not-sent';
  try {
    return current.sendText(text) ? 'queued' : 'not-sent';
  } catch {
    return 'not-sent';
  }
}
