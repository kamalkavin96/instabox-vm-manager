export type LogEvent = { event: string; data: string };
const MAX_EVENT = 512 * 1024;

/** Incremental SSE decoder; preserves split UTF-8 characters and multi-line data. */
export class SpaceSseDecoder {
  private readonly decoder = new TextDecoder();
  private pending = '';
  private event = 'message';
  private data: string[] = [];
  private chars = 0;
  feed(chunk: Uint8Array, emit: (record: LogEvent) => void) {
    this.pending += this.decoder.decode(chunk, { stream: true });
    let end: number;
    while ((end = this.pending.indexOf('\n')) >= 0) {
      const line = this.pending.slice(0, end).replace(/\r$/, '');
      this.pending = this.pending.slice(end + 1);
      if (line.length > MAX_EVENT) throw new Error('Log event exceeded the size limit.');
      if (!line) {
        if (this.data.length) emit({ event: this.event, data: this.data.join('\n') });
        this.event = 'message'; this.data = []; this.chars = 0;
      } else if (!line.startsWith(':')) {
        const separator = line.indexOf(':');
        const field = separator === -1 ? line : line.slice(0, separator);
        const value = separator === -1 ? '' : line.slice(separator + 1).replace(/^ /, '');
        if (field === 'event') this.event = value;
        if (field === 'data') {
          this.chars += value.length + 1;
          if (this.chars > MAX_EVENT) throw new Error('Log event exceeded the size limit.');
          this.data.push(value);
        }
      }
    }
    if (this.pending.length > MAX_EVENT) throw new Error('Log event exceeded the size limit.');
  }
}
export const LOG_LIMIT = 500_000;
export const LINE_LIMIT = 3000;
/** Trim oldest data, with limits on both total characters and line count. */
export function appendSpaceLogs(previous: string, incoming: string): string {
  const combined = (previous + incoming).slice(-LOG_LIMIT);
  const lines = combined.split('\n');
  return lines.length > LINE_LIMIT + 1 ? lines.slice(-LINE_LIMIT - 1).join('\n') : combined;
}

/** A transport watchdog measures inactivity, not total connection age. */
export function createLogIdleWatchdog(onIdle: () => void, timeoutMs = 45_000) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    touch() {
      if (timer !== undefined) clearTimeout(timer);
      timer = setTimeout(() => { timer = undefined; onIdle(); }, timeoutMs);
    },
    stop() {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
    },
  };
}
export function logReconnectDelay(failures: number, status?: number): number {
  if (status === 429) return 30_000;
  return Math.min(30_000, 1500 * (2 ** Math.max(0, Math.min(8, failures))));
}
