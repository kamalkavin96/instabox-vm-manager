// A shared, FIFO launcher for SSH workspace panes. This limits startup bursts,
// not the number of terminals that can stay open. It is deliberately separate
// from the application's authenticated WebSocket capacity limit.
type Finish = (started?: boolean) => void;
type Start = (finish: Finish) => void;
type Timer = ReturnType<typeof setTimeout>;
interface Ticket {
  start: Start;
  state: 'waiting' | 'running' | 'done';
  settle?: Timer;
}

export function createTerminalStartupQueue(
  maxStarting = 4,
  spacingMs = 400,
  settleMs = 3000,
) {
  if (!Number.isInteger(maxStarting) || maxStarting < 1 ||
      !Number.isFinite(spacingMs) || spacingMs < 0 ||
      !Number.isFinite(settleMs) || settleMs < 0) {
    throw new Error('Invalid terminal startup queue configuration');
  }
  const waiting: Ticket[] = [];
  let running = 0;
  let nextStart = 0;
  let wake: Timer | undefined;
  let pumping = false;

  function release(ticket: Ticket) {
    if (ticket.state === 'done') return;
    if (ticket.settle !== undefined) clearTimeout(ticket.settle);
    if (ticket.state === 'running') running--;
    else {
      const index = waiting.indexOf(ticket);
      if (index >= 0) waiting.splice(index, 1);
    }
    ticket.state = 'done';
    pump();
  }

  function pump() {
    if (pumping) return;
    pumping = true;
    try {
      if (wake !== undefined) { clearTimeout(wake); wake = undefined; }
      while (waiting.length && running < maxStarting) {
        const delay = nextStart - Date.now();
        if (delay > 0) {
          wake = setTimeout(() => { wake = undefined; pump(); }, delay);
          return;
        }
        const ticket = waiting.shift()!;
        ticket.state = 'running';
        running++;
        nextStart = Date.now() + spacingMs;
        const finish: Finish = (started = false) => {
          if (ticket.state !== 'running') return;
          // CONNECTED acknowledges the local PTY, not the upstream authentication.
          // Keep a startup slot briefly to spread the gateway's SSH handshakes.
          if (started && settleMs > 0) {
            if (ticket.settle === undefined) {
              ticket.settle = setTimeout(() => release(ticket), settleMs);
            }
            return;
          }
          release(ticket);
        };
        try { ticket.start(finish); }
        catch { release(ticket); console.error('Terminal startup callback failed'); }
      }
    } finally { pumping = false; }
  }

  return {
    enqueue(start: Start): () => void {
      const ticket: Ticket = { start, state: 'waiting' };
      waiting.push(ticket);
      pump();
      // Cancellation removes a pending task or releases its active slot.
      // The caller remains responsible for closing a started WebSocket.
      return () => release(ticket);
    },
  };
}

const queue = createTerminalStartupQueue();
export const enqueueTerminalStartup = (start: Start) => queue.enqueue(start);
