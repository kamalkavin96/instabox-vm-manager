import { useEffect, useRef, useState } from 'react';
import { Terminal } from '@xterm/xterm';
import { toast } from 'sonner';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';

import { getWebSocketUrl } from '@/config/apiConfig';
import type { TerminalHandle, TerminalStatus } from '../types/terminal.types';
import { encodeBinaryInput, MAX_INPUT_CHARS, MAX_SOCKET_BUFFER } from '../utils/terminal.utils';
import { enqueueTerminalStartup } from '../utils/terminalStartupQueue';
import { afterReaderStarted, afterTerminalOutput, type TerminalReadiness } from '../utils/terminalReadiness';
import { INSTABOX_TERMINAL_THEME, INSTABOX_TERMINAL_FONT, INSTABOX_TERMINAL_LINE_HEIGHT } from '../utils/terminalTheme';

interface Options {
  machineId: string;
  fontSize: number;
  onStatus: (id: string, status: TerminalStatus) => void;
  onTyping: (id: string, data: string) => void;
  register: (id: string, handle: TerminalHandle | null) => void;
}

const CONNECT_TIMEOUT_MS = 45_000;

export function useTerminalSession(options: Options) {
  const { machineId, fontSize } = options;
  const hostRef = useRef<HTMLDivElement>(null);
  const terminalRef = useRef<Terminal | null>(null);
  const fitRef = useRef<(() => void) | null>(null);
  const latest = useRef(options);
  const [status, setStatus] = useState<TerminalStatus>('queued');
  const [attempt, setAttempt] = useState(0);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => { latest.current = options; }, [options]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let frame = 0;
    let timeout: number | undefined;
    let socket: WebSocket | undefined;
    let cancelStartup: (() => void) | undefined;
    let lastSize = '';
    let statusValue: TerminalStatus = 'connecting';

    const terminal = new Terminal({
      cursorBlink: true,
      fontSize: latest.current.fontSize,
      fontFamily: INSTABOX_TERMINAL_FONT,
      lineHeight: INSTABOX_TERMINAL_LINE_HEIGHT,
      scrollback: 1500,
      allowTransparency: false,
      theme: { ...INSTABOX_TERMINAL_THEME },
    });
    const fit = new FitAddon();
    terminal.loadAddon(fit);
    terminal.open(host);
    terminalRef.current = terminal;

    const updateStatus = (next: TerminalStatus) => {
      if (disposed) return;
      statusValue = next;
      setStatus(next);
      latest.current.onStatus(machineId, next);
    };

    const send = (payload: object): boolean => {
      if (disposed || socket?.readyState !== WebSocket.OPEN ||
          socket.bufferedAmount > MAX_SOCKET_BUFFER) return false;
      try {
        socket.send(JSON.stringify(payload));
        return true;
      } catch {
        return false;
      }
    };

    const sendText = (data: string) =>
      (statusValue === 'connected' || statusValue === 'waiting-output') && !!data && data.length <= MAX_INPUT_CHARS && send({ type: 'INPUT', data });

    const resize = () => {
      if (disposed || host.clientWidth < 20 || host.clientHeight < 20) return;
      try { fit.fit(); } catch { return; }
      const { cols, rows } = terminal;
      const width = host.clientWidth;
      const height = host.clientHeight;
      const key = `${cols}:${rows}:${width}:${height}`;
      if (key === lastSize) return;
      if (send({ type: 'RESIZE', cols, rows, width, height })) lastSize = key;
    };
    const scheduleFit = () => {
      if (disposed) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(resize);
    };
    fitRef.current = scheduleFit;
    const observer = new ResizeObserver(scheduleFit);
    observer.observe(host);
    window.addEventListener('resize', scheduleFit);
    void document.fonts.ready.then(scheduleFit).catch(() => undefined);

    // Browser keyboard and SGR mouse reports use text. Only input from
    // a focused terminal is eligible for mirroring; the parent applies
    // a further conservative escape/control filter.
    let lastInputWarning = 0;
    const warnInputFailure = () => {
      if (Date.now() - lastInputWarning > 3000) {
        lastInputWarning = Date.now();
        toast.warning('Terminal input was not queued. Check connection or input size.');
      }
    };
    const textSubscription = terminal.onData((data) => {
      if (!sendText(data)) {
        if (terminal.element?.contains(document.activeElement)) warnInputFailure();
        return;
      }
      if (statusValue === 'connected' && terminal.element?.contains(document.activeElement)) {
        latest.current.onTyping(machineId, data);
      }
    });
    const binarySubscription = terminal.onBinary((data) => {
      // ASCII legacy mouse reports are safe through the existing UTF-8
      // INPUT endpoint. High bytes require the backend binary codec.
      const ascii = Array.from(data).every((ch) => ch.charCodeAt(0) < 128);
      const sent = ascii ? sendText(data) :
        statusValue === 'connected' && data.length <= MAX_INPUT_CHARS && send({ type: 'INPUT_BINARY', data: encodeBinaryInput(data) });
      if (!sent) warnInputFailure();
    });

    latest.current.register(machineId, {
      sendText,
      focus: () => terminal.focus(),
      reconnect: () => { setEnabled(true); setAttempt((n) => n + 1); },
      disconnect: () => setEnabled(false),
      clear: () => terminal.clear(),
    });

    if (enabled) {
      updateStatus('queued');
      cancelStartup = enqueueTerminalStartup((finish) => {
        if (disposed) { finish(); return; }
        updateStatus('connecting');
        let readiness: TerminalReadiness = 'connecting';
        const acknowledge = () => {
          if (disposed || statusValue === 'error') return;
          const next = afterReaderStarted(readiness);
          if (next === readiness) return;
          readiness = next;
          lastSize = '';
          updateStatus(next);
          scheduleFit();
          finish(true);
        };
        const writeOutput = (data: string | Uint8Array) => {
          if (disposed) return;
          if (data.length > 0 && statusValue !== 'error') {
            acknowledge();
            const next = afterTerminalOutput(readiness, data.length);
            if (next !== readiness) {
              readiness = next;
              window.clearTimeout(timeout);
              updateStatus(next);
              scheduleFit();
            }
          }
          terminal.write(data);
        };
        try {
          socket = new WebSocket(getWebSocketUrl(
            `/ws/machines/${encodeURIComponent(machineId)}/terminal`,
          ));
          socket.binaryType = 'arraybuffer';
          socket.onopen = () => {
            if (disposed) return;
            // WebSocket transport is open; output readiness is still pending.
            lastSize = '';
            scheduleFit();
          };
          socket.onmessage = (event) => {
            if (disposed) return;
            if (event.data instanceof ArrayBuffer) {
              writeOutput(new Uint8Array(event.data));
              return;
            }
            if (typeof event.data !== 'string') return;
            let message: { type?: string; data?: unknown; message?: unknown };
            try { message = JSON.parse(event.data); }
            catch { terminal.write(event.data); return; }
            if (!message || typeof message !== 'object') return;
            if (message.type === 'CONNECTED') acknowledge();
            else if (message.type === 'OUTPUT') writeOutput(String(message.data ?? ''));
            else if (message.type === 'ERROR' || message.type === 'error') {
              const safe = String(message.data ?? message.message ?? 'Terminal error')
                .split('').filter((ch) => (ch.charCodeAt(0) >= 32 && ch.charCodeAt(0) !== 127)).join('');
              terminal.writeln('\r\n[SSH] ' + safe.slice(0, 1000));
              if (readiness !== 'connected') { updateStatus('error'); finish(); }
            }
          };
          socket.onerror = () => {
            if (disposed) return;
            updateStatus('error');
            finish();
          };
          socket.onclose = (event) => {
            if (disposed) return;
            window.clearTimeout(timeout);
            finish();
            const failed = statusValue === 'error' || readiness !== 'connected' ||
              (event.code !== 1000 && event.code !== 1001);
            updateStatus(failed ? 'error' : 'disconnected');
            const safeReason = event.reason.split('').filter(ch =>
              ch.charCodeAt(0) >= 32 && ch.charCodeAt(0) !== 127).join('').slice(0, 120);
            terminal.writeln('\r\n[Session closed: ' + event.code +
              (safeReason ? ' · ' + safeReason : '') + '. Reconnect to open a new shell.]');
            if (event.code === 1013) {
              terminal.writeln('[Server capacity reached. Check APP_MAX_WEBSOCKETS and existing sessions.]');
            } else if (event.code === 1006) {
              terminal.writeln('[Connection interrupted. Check backend, proxy, or SSH provider logs.]');
            }
          };
          // The full timeout begins when this pane's queued startup begins.
          // CONNECTED alone does not cancel it: only actual output does.
          timeout = window.setTimeout(() => {
            if (readiness !== 'connected' && !disposed) {
              const reason = readiness === 'waiting-output'
                ? 'SSH reader started but no terminal output arrived within 45 seconds.'
                : 'SSH terminal startup timed out before the output reader started.';
              updateStatus('error');
              terminal.writeln('\r\n[' + reason + ' Reconnect to retry.]');
              finish();
              if (socket && socket.readyState < WebSocket.CLOSING) socket.close();
            }
          }, CONNECT_TIMEOUT_MS);
        } catch {
          finish();
          updateStatus('error');
          terminal.writeln('[Unable to open WebSocket]');
        }
      });
    } else {
      updateStatus('disconnected');
      terminal.writeln('[Disconnected. Reconnect to open a shell.]');
    }
    scheduleFit();

    return () => {
      disposed = true;
      cancelStartup?.();
      window.clearTimeout(timeout);
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', scheduleFit);
      textSubscription.dispose();
      binarySubscription.dispose();
      if (socket) {
        socket.onopen = socket.onclose = socket.onerror = socket.onmessage = null;
        if (socket.readyState < WebSocket.CLOSING) socket.close();
      }
      terminal.dispose();
      terminalRef.current = null;
      fitRef.current = null;
      latest.current.register(machineId, null);
    };
  }, [machineId, attempt, enabled]);

  // Changing font size must not reconnect the shell.
  useEffect(() => {
    if (terminalRef.current) terminalRef.current.options.fontSize = fontSize;
    fitRef.current?.();
  }, [fontSize]);

  return { hostRef, status };
}
