import { useEffect, useRef, useState } from 'react';
import { Terminal } from '@xterm/xterm';
import { toast } from 'sonner';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';

import { getWebSocketUrl } from '@/config/apiConfig';
import type { TerminalHandle, TerminalStatus } from '../types/terminal.types';
import { encodeBinaryInput, MAX_INPUT_CHARS, MAX_SOCKET_BUFFER } from '../utils/terminal.utils';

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
  const [status, setStatus] = useState<TerminalStatus>('connecting');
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
    let lastSize = '';
    let statusValue: TerminalStatus = 'connecting';

    const terminal = new Terminal({
      cursorBlink: true,
      fontSize: latest.current.fontSize,
      fontFamily: "'JetBrains Mono', 'Cascadia Mono', Consolas, Menlo, 'Liberation Mono', monospace",
      lineHeight: 1.15,
      scrollback: 1500,
      theme: {
        background: '#0b1019', foreground: '#dbe5f0', cursor: '#7dd3fc',
        selectionBackground: '#24496a', black: '#111827', brightBlack: '#64748b',
        red: '#f87171', green: '#4ade80', yellow: '#fbbf24', blue: '#60a5fa',
        magenta: '#c084fc', cyan: '#67e8f9', white: '#e2e8f0',
      },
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
      !!data && data.length <= MAX_INPUT_CHARS && send({ type: 'INPUT', data });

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
      if (terminal.element?.contains(document.activeElement)) {
        latest.current.onTyping(machineId, data);
      }
    });
    const binarySubscription = terminal.onBinary((data) => {
      // ASCII legacy mouse reports are safe through the existing UTF-8
      // INPUT endpoint. High bytes require the backend binary codec.
      const ascii = Array.from(data).every((ch) => ch.charCodeAt(0) < 128);
      const sent = ascii ? sendText(data) :
        data.length <= MAX_INPUT_CHARS && send({ type: 'INPUT_BINARY', data: encodeBinaryInput(data) });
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
      updateStatus('connecting');
      try {
        socket = new WebSocket(getWebSocketUrl(
          `/ws/machines/${encodeURIComponent(machineId)}/terminal`,
        ));
        socket.binaryType = 'arraybuffer';
        socket.onopen = () => {
          if (disposed) return;
          window.clearTimeout(timeout);
          lastSize = '';
          updateStatus('connected');
          scheduleFit();
        };
        socket.onmessage = (event) => {
          if (disposed) return;
          if (event.data instanceof ArrayBuffer) {
            terminal.write(new Uint8Array(event.data));
            return;
          }
          if (typeof event.data !== 'string') return;
          let message: { type?: string; data?: unknown; message?: unknown };
          try { message = JSON.parse(event.data); }
          catch { terminal.write(event.data); return; }
          if (!message || typeof message !== 'object') return;
          if (message.type === 'OUTPUT') terminal.write(String(message.data ?? ''));
          else if (message.type === 'ERROR' || message.type === 'error') {
            // Error data is untrusted: do not interpret remote control codes.
            const safe = String(message.data ?? message.message ?? 'Terminal error')
              .split('').filter((ch) => (ch.charCodeAt(0) >= 32 && ch.charCodeAt(0) !== 127)).join('');
            terminal.writeln('\r\n[SSH] ' + safe.slice(0, 1000));
          }
        };
        socket.onerror = () => {
          if (disposed) return;
          updateStatus('error');
        };
        socket.onclose = () => {
          if (disposed) return;
          window.clearTimeout(timeout);
          updateStatus(statusValue === 'error' ? 'error' : 'disconnected');
          terminal.writeln('\r\n[Session closed. Reconnect to open a new shell.]');
        };
        timeout = window.setTimeout(() => {
          if (socket?.readyState === WebSocket.CONNECTING && !disposed) {
            updateStatus('error');
            socket.close();
          }
        }, CONNECT_TIMEOUT_MS);
      } catch {
        updateStatus('error');
        terminal.writeln('[Unable to open WebSocket]');
      }
    } else {
      updateStatus('disconnected');
      terminal.writeln('[Disconnected. Reconnect to open a shell.]');
    }
    scheduleFit();

    return () => {
      disposed = true;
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
