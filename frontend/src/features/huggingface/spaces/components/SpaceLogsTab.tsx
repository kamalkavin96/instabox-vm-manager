import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowDown, Lock, Unlock, RefreshCw, Pause, Play, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { openSpaceLogs, SpaceOperationError, type SpaceLogType } from '../api/spaceOperationsApi';
import { SpaceSseDecoder, LOG_LIMIT, LINE_LIMIT, createLogIdleWatchdog, logReconnectDelay } from '../utils/spaceLogStream';
import { SpaceLogBuffer, getLogLevel, type LogLine, type LogLevel } from '../utils/spaceLogBuffer';
import type { HuggingFaceSpaceIdentifier } from '../types/space.types';

type StreamStatus = 'connecting' | 'live' | 'reconnecting' | 'paused' | 'error';
const ROW_HEIGHT = 22;
const IDLE_TIMEOUT_MS = 45_000;
const levelColor: Record<LogLevel, string> = {
  TRACE: '#858585', DEBUG: '#c586c0', INFO: '#4ec9b0', WARN: '#dcdcaa',
  ERROR: '#f48771', FATAL: '#ff7373', OTHER: '#d4d4d4',
};

const LogText = memo(function LogText({ line }: { line: LogLine }) {
  const level = getLogLevel(line.text);
  // ANSI foreground colors override the fallback severity highlighting.
  return <>{line.spans.map((span, i) => <span key={i}
    style={{ color: span.color ?? (level === 'OTHER' ? undefined : levelColor[level]),
      fontWeight: span.bold ? 600 : undefined, fontStyle: span.italic ? 'italic' : undefined,
      textDecoration: span.underline ? 'underline' : undefined }}>{span.text}</span>)}
    {line.clipped && <span className="text-[#858585]"> [line truncated]</span>}
  </>;
});

function LogViewer({ identifier, type, active }: { identifier: HuggingFaceSpaceIdentifier; type: SpaceLogType; active: boolean }) {
  const { accountId, owner, spaceName } = identifier;
  const buffer = useRef(new SpaceLogBuffer(LOG_LIMIT, LINE_LIMIT));
  const [snapshot, setSnapshot] = useState(() => buffer.current.snapshot());
  const [status, setStatus] = useState<StreamStatus>('connecting');
  const [message, setMessage] = useState('');
  const [follow, setFollow] = useState(true);
  const [paused, setPaused] = useState(false);
  const [generation, setGeneration] = useState(0);
  const viewport = useRef<HTMLDivElement>(null);
  const followRef = useRef(true);
  // After receiving initial history, reconnect only to new output (the provider has no resume cursor).
  const seenReady = useRef(false);
  const previousHead = useRef<number | undefined>(undefined);
  const virtual = useVirtualizer({
    count: snapshot.lines.length,
    getScrollElement: () => viewport.current,
    estimateSize: () => ROW_HEIGHT,
    getItemKey: index => snapshot.lines[index]?.id ?? index,
    overscan: 12,
    enabled: active,
  });

  useLayoutEffect(() => {
    if (!active || !viewport.current) return;
    const element = viewport.current;
    const head = snapshot.lines[0]?.id;
    if (follow) element.scrollTop = element.scrollHeight;
    else if (head !== undefined && previousHead.current !== undefined && head > previousHead.current) {
      // Preserve a locked viewport when old fixed-height rows are evicted.
      element.scrollTop = Math.max(0, element.scrollTop - (head - previousHead.current) * ROW_HEIGHT);
    }
    previousHead.current = head;
  }, [snapshot, follow, active]);

  useEffect(() => {
    if (!active || paused) return;
    const lifecycle = new AbortController();
    let connection: AbortController | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let flushTimer: ReturnType<typeof setTimeout> | undefined;
    let watchdog: ReturnType<typeof createLogIdleWatchdog> | undefined;
    let failures = 0;
    let dirty = false;

    const flush = () => {
      if (flushTimer !== undefined) clearTimeout(flushTimer);
      flushTimer = undefined;
      if (!lifecycle.signal.aborted && dirty) {
        dirty = false;
        setSnapshot(buffer.current.snapshot());
      }
    };
    const enqueue = (line: string) => {
      buffer.current.push(line.endsWith('\n') ? line : line + '\n');
      dirty = true;
      if (flushTimer === undefined) flushTimer = setTimeout(flush, 100);
    };
    const reconnect = (delay: number) => {
      if (lifecycle.signal.aborted) return;
      setStatus('reconnecting');
      retryTimer = setTimeout(() => void run(), delay);
    };

    async function run() {
      if (lifecycle.signal.aborted) return;
      const controller = new AbortController();
      connection = controller;
      setStatus(seenReady.current ? 'reconnecting' : 'connecting');
      let connectedAt = 0;
      let failure: SpaceOperationError | null = null;
      let terminalProblem = false;
      let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
      // Sliding idle watchdog: every received chunk/keepalive extends the deadline.
      // Healthy streams never reconnect just because time has passed.
      const currentWatchdog = createLogIdleWatchdog(() => controller.abort(), IDLE_TIMEOUT_MS);
      watchdog = currentWatchdog;
      currentWatchdog.touch();
      try {
        const response = await openSpaceLogs({ accountId, owner, spaceName }, type, seenReady.current ? 0 : 200, controller.signal);
        if (!response.body) throw new SpaceOperationError(502, 'Log stream unavailable.');
        reader = response.body.getReader();
        currentWatchdog.touch();
        const decoder = new SpaceSseDecoder();
        while (!lifecycle.signal.aborted && !controller.signal.aborted) {
          const { value, done } = await reader.read();
          if (done) break;
          currentWatchdog.touch();
          decoder.feed(value, record => {
            if (lifecycle.signal.aborted || failure) return;
            let event: { text?: unknown; timestamp?: unknown; status?: unknown; retryable?: unknown; message?: unknown };
            try { event = JSON.parse(record.data) as typeof event; } catch { return; }
            if (!event || typeof event !== 'object') return;
            if (record.event === 'ready') {
              connectedAt = Date.now();
              seenReady.current = true;
              setStatus('live');
              setMessage('');
            } else if (record.event === 'line' && typeof event.text === 'string') {
              const timestamp = typeof event.timestamp === 'string' && event.timestamp.length <= 64 ? event.timestamp : '';
              // Timestamp is painted separately using an allowlisted ANSI foreground; log content is parsed as text.
              enqueue((timestamp ? '\x1b[90m[' + timestamp + ']\x1b[0m ' : '') + event.text);
            } else if (record.event === 'problem') {
              const code = typeof event.status === 'number' ? event.status : 502;
              terminalProblem = event.retryable === false;
              failure = new SpaceOperationError(code, typeof event.message === 'string' ? event.message : 'Log stream unavailable.');
            }
          });
          if (failure) break;
        }
      } catch (error) {
        if (!lifecycle.signal.aborted && error instanceof SpaceOperationError) failure = error;
        else if (!lifecycle.signal.aborted) failure = new SpaceOperationError(502, controller.signal.aborted ? 'Log connection stalled.' : 'Log connection interrupted.');
      } finally {
        currentWatchdog.stop();
        if (watchdog === currentWatchdog) watchdog = undefined;
        controller.abort();
        if (reader) {
          try { await reader.cancel(); } catch { /* Already closed. */ }
          reader.releaseLock();
        }
        if (connection === controller) connection = null;
        flush();
      }
      if (lifecycle.signal.aborted) return;
      const problem = failure as SpaceOperationError | null;
      if (terminalProblem || (problem && [400, 401, 403, 404].includes(problem.status))) {
        setStatus('error');
        setMessage(problem?.message ?? 'Log authorization expired. Reconnect after signing in.');
        return;
      }
      // Rapid EOFs (e.g. a completed build) use backoff rather than hammering the provider.
      if (connectedAt && Date.now() - connectedAt >= 30_000) failures = 0; else failures++;
      if (failures >= 8) {
        setStatus('error');
        setMessage(problem?.message ?? 'Provider log stream ended repeatedly. Reconnect when needed.');
        return;
      }
      setMessage(problem?.message ?? 'Provider stream ended; waiting for new output.');
      reconnect(logReconnectDelay(failures, problem?.status));
    }
    void run();
    return () => {
      // Preserve the live buffer (including lines waiting for a render flush) when switching tabs.
      lifecycle.abort();
      connection?.abort();
      if (retryTimer !== undefined) clearTimeout(retryTimer);
      if (flushTimer !== undefined) clearTimeout(flushTimer);
      watchdog?.stop();
    };
  }, [accountId, owner, spaceName, type, active, paused, generation]);

  // A tab that was hidden for a moment may have received buffered rows immediately before cancellation.
  useEffect(() => { if (active) setSnapshot(buffer.current.snapshot()); }, [active, paused, generation]);

  function changeFollow(next: boolean) {
    followRef.current = next;
    setFollow(next);
    if (next && viewport.current) viewport.current.scrollTop = viewport.current.scrollHeight;
  }
  function restart() {
    // Reconnect changes only the transport; do not clear output, reset scroll, or remount the viewer.
    setMessage('');
    setStatus('connecting');
    setPaused(false);
    setGeneration(old => old + 1);
  }
  function togglePause() {
    if (!paused) {
      setPaused(true);
      setStatus('paused');
      setMessage('Stream paused. Resume continues live; retained output is preserved.');
    } else restart();
  }
  function clear() {
    buffer.current.reset();
    previousHead.current = undefined;
    setSnapshot(buffer.current.snapshot());
  }

  return <section className="min-w-0 overflow-hidden rounded-xl border bg-card">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
      <div className="flex items-center gap-2">
        <Badge variant={status === 'live' ? 'secondary' : 'outline'}>
          <span className={`size-2 rounded-full ${status === 'live' ? 'bg-emerald-500' : status === 'error' ? 'bg-destructive' : 'bg-muted-foreground'}`} />
          {status === 'live' ? 'Live' : status === 'connecting' ? 'Connecting' : status === 'reconnecting' ? 'Waiting to reconnect' : status === 'paused' ? 'Paused' : 'Disconnected'}
        </Badge>
        <span className="text-xs tabular-nums text-muted-foreground">{snapshot.lines.length.toLocaleString()} lines</span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <Button type="button" size="sm" variant={follow ? 'outline' : 'secondary'} aria-pressed={!follow} onClick={() => changeFollow(!follow)}>{follow ? <Unlock /> : <Lock />} {follow ? 'Auto-scroll' : 'Scroll locked'}</Button>
        <Button type="button" size="sm" variant="outline" onClick={() => changeFollow(true)}><ArrowDown /> Bottom</Button>
        <Button type="button" size="sm" variant="outline" onClick={togglePause}>{paused ? <Play /> : <Pause />}{paused ? 'Resume' : 'Pause'}</Button>
        <Button type="button" size="sm" variant="outline" onClick={restart}><RefreshCw /> Reconnect</Button>
        <Button type="button" size="sm" variant="ghost" onClick={clear}><Trash2 /> Clear</Button>
      </div>
    </div>
    {/* Stable height: connection status updates do not shift the log viewport. */}
    <div className="flex min-h-8 items-center border-b px-4 text-xs text-muted-foreground" role="status">
      {message || (status === 'live' ? 'Connected · listening for live output' : status === 'connecting' ? 'Opening log stream…' : ' ')}
    </div>
    <div ref={viewport} tabIndex={0} aria-label={type === 'build' ? 'Build log output' : 'Container log output'}
      onWheel={event => { if (event.deltaY < 0 && followRef.current) changeFollow(false); }}
      onScroll={() => {
        const element = viewport.current;
        if (element && followRef.current && element.scrollHeight - element.scrollTop - element.clientHeight > 44) changeFollow(false);
      }}
      className="h-[min(65vh,650px)] min-h-72 overflow-auto overscroll-contain bg-[#1e1f24] font-mono text-[12px] text-[#d4d4d4]">
      {snapshot.lines.length === 0 ?
        <p className="p-4 text-[#a0a0a8]">{status === 'error' ? 'No output. Reconnect to try again.' : status === 'paused' ? 'Stream paused.' : 'Waiting for log output…'}</p> :
        <div className="relative min-w-full" style={{ height: virtual.getTotalSize() }}>
          {virtual.getVirtualItems().map(row => {
            const line = snapshot.lines[row.index];
            if (!line) return null;
            const level = getLogLevel(line.text);
            return <div key={line.id} className="absolute left-0 top-0 flex h-[22px] w-max min-w-full items-center gap-2 pr-3 hover:bg-[#292b30]"
              style={{ transform: `translateY(${row.start}px)` }}>
              <span className="w-14 shrink-0 select-none border-r border-[#34353b] pr-2 text-right text-[#85858d]">{line.id}</span>
              <span className="w-12 shrink-0 select-none text-[10px] font-semibold" style={{ color: levelColor[level] }}>{level === 'OTHER' ? 'OUT' : level}</span>
              <span className="whitespace-pre leading-[22px]"><LogText line={line} />{!line.text && '\u00a0'}</span>
            </div>;
          })}
        </div>}
    </div>
    <div className="flex flex-wrap justify-between gap-2 border-t px-4 py-2 text-xs text-muted-foreground">
      <span>{snapshot.truncated ? 'Older or oversized output discarded · ' : ''}Latest {LINE_LIMIT.toLocaleString()} lines / {LOG_LIMIT.toLocaleString()} chars</span>
      <span>{follow ? 'Following live output' : 'Scroll locked'} · Reconnect preserves displayed logs</span>
    </div>
  </section>;
}

export default function SpaceLogsTab({ identifier, active }: { identifier: HuggingFaceSpaceIdentifier; active: boolean }) {
  const [type, setType] = useState<SpaceLogType>('build');
  const [visited, setVisited] = useState<SpaceLogType[]>(['build']);
  function select(next: SpaceLogType) {
    setType(next);
    setVisited(old => old.includes(next) ? old : [...old, next]);
  }
  return <div className="min-w-0 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-4 py-3">
      <div><h3 className="font-semibold">Space logs</h3><p className="mt-0.5 text-xs text-muted-foreground">Live Hugging Face build and container output.</p></div>
      <div className="flex gap-1 rounded-lg border p-1">
        <Button type="button" size="sm" variant={type === 'build' ? 'secondary' : 'ghost'} onClick={() => select('build')}>Build log</Button>
        <Button type="button" size="sm" variant={type === 'run' ? 'secondary' : 'ghost'} onClick={() => select('run')}>Container log</Button>
      </div>
    </div>
    {visited.map(logType => <div key={logType} hidden={type !== logType} className={type === logType ? 'min-w-0' : 'hidden'}>
      <LogViewer identifier={identifier} type={logType} active={active && type === logType} />
    </div>)}
  </div>;
}
