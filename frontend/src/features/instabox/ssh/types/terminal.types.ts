export type TerminalStatus = 'queued' | 'connecting' | 'waiting-output' | 'connected' | 'disconnected' | 'error';

export type TargetScope = 'focused' | 'selected' | 'all';

export interface TerminalHandle {
  sendText(data: string): boolean;
  focus(): void;
  reconnect(): void;
  disconnect(): void;
  clear(): void;
}

export interface TerminalTarget {
  id: string;
  name: string;
}

export interface PendingAction {
  kind: 'send' | 'broadcast' | 'open' | 'close' | 'reconnect' | 'disconnect';
  targets: TerminalTarget[];
  text?: string;
  title?: string;
  preview?: string;
  sessionVersions?: Record<string, number>;
}

export interface BroadcastState {
  ids: string[];
  sessionVersions: Record<string, number>;
}
