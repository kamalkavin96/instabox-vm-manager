// A WebSocket upgrade or local PTY acknowledgment is not evidence that
// the terminal output stream is actually delivering bytes to the browser.
export type TerminalReadiness = 'connecting' | 'waiting-output' | 'connected';

export function afterReaderStarted(state: TerminalReadiness): TerminalReadiness {
  return state === 'connecting' ? 'waiting-output' : state;
}

export function afterTerminalOutput(state: TerminalReadiness, length: number): TerminalReadiness {
  return length > 0 ? 'connected' : state;
}
