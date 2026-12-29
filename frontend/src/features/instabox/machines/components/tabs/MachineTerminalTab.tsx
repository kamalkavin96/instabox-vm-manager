import { useEffect, useRef, useState } from 'react';

import {
  RefreshCw,
  Maximize2,
  Minimize2,
  ExternalLink,
  Terminal as TerminalIcon,
} from 'lucide-react';

import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';

import '@xterm/xterm/css/xterm.css';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { getWebSocketUrl } from '@/config/apiConfig';
import SingleTerminalCommandLibrary from '@/features/instabox/ssh/components/SingleTerminalCommandLibrary';
import type { SingleTerminalCommandSession } from '@/features/instabox/ssh/utils/singleTerminalCommand';
import { MAX_INPUT_CHARS, MAX_SOCKET_BUFFER } from '@/features/instabox/ssh/utils/terminal.utils';

// ============================================================
// TYPES
// ============================================================

type TerminalStatus =
  | 'Connected'
  | 'Connecting'
  | 'Disconnected'
  | 'Error';

interface Props {
  machineId: string;
  machineName?: string;
}

// ============================================================
// CONSTANTS
// ============================================================

const STATUS_COLORS: Record<TerminalStatus, string> = {
  Connected: 'text-emerald-600 dark:text-emerald-400',
  Connecting: 'text-amber-600 dark:text-amber-400',
  Disconnected: 'text-muted-foreground',
  Error: 'text-destructive',
};

// Temporary mouse diagnostics
const DEBUG_MOUSE = true;

// ============================================================
// TERMINAL COMPONENT
// ============================================================

export default function MachineTerminalTab({
  machineId,
  machineName,
}: Readonly<Props>) {

  const containerRef = useRef<HTMLDivElement>(null);

  // A new identity is created for each WebSocket lifetime. Saved-command
  // confirmations must never be delivered to a later reconnect or another VM.
  const commandSessionRef = useRef<SingleTerminalCommandSession | null>(null);

  const [status, setStatus] =
    useState<TerminalStatus>('Disconnected');

  const [attempt, setAttempt] = useState(0);

  const [expanded, setExpanded] = useState(false);

  // ==========================================================
  // TERMINAL INITIALIZATION
  // ==========================================================

  useEffect(() => {

    const container = containerRef.current;

    if (!container) return;

    let disposed = false;

    let resizeFrame = 0;

    const terminal = new Terminal({

      cursorBlink: true,

      cursorStyle: 'block',

      fontSize: 13,

      fontFamily:
        "'JetBrains Mono', 'Cascadia Mono', Consolas, " +
        "'Menlo', 'Liberation Mono', monospace",

      scrollback: 3000,

      lineHeight: 1.2,

      theme: {
        background: '#0B0F17',
        foreground: '#F1F5F9',
        cursor: '#38BDF8',
        green: '#34D399',
        red: '#F87171',
        yellow: '#FBBF24',
        blue: '#60A5FA',
      },

    });

    // ========================================================
    // FIT ADDON
    // ========================================================

    const fitAddon = new FitAddon();

    terminal.loadAddon(fitAddon);

    terminal.open(container);

    // ========================================================
    // MOUSE EVENT DIAGNOSTICS
    // ========================================================

    const handleMouseDown = (event: MouseEvent) => {

      if (!DEBUG_MOUSE || disposed) return;

      console.log('[SSH TERMINAL] Mouse clicked', {

        button: event.button,

        buttons: event.buttons,

        mouseTrackingMode: terminal.modes.mouseTrackingMode,

        cols: terminal.cols,

        rows: terminal.rows,

        clientX: event.clientX,

        clientY: event.clientY,

        shiftKey: event.shiftKey,

        ctrlKey: event.ctrlKey,

        altKey: event.altKey,

        metaKey: event.metaKey,

        target: event.target,

      });

    };

    if (DEBUG_MOUSE) {

      container.addEventListener(
        'mousedown',
        handleMouseDown,
        true
      );

    }

    // ========================================================
    // WEBSOCKET CONNECTION
    // ========================================================

    const socket = new WebSocket(
      getWebSocketUrl(
        `/ws/machines/${encodeURIComponent(machineId)}/terminal`
      )
    );

    setStatus('Connecting');

    const commandSession: SingleTerminalCommandSession = {
      machineId,
      sendText(data) {
        if (
          disposed ||
          commandSessionRef.current !== commandSession ||
          socket.readyState !== WebSocket.OPEN ||
          socket.bufferedAmount > MAX_SOCKET_BUFFER ||
          !data || data.length > MAX_INPUT_CHARS
        ) return false;

        try {
          socket.send(JSON.stringify({ type: 'INPUT', data }));
          return true;
        } catch {
          return false;
        }
      },
      focus() {
        if (!disposed && commandSessionRef.current === commandSession) terminal.focus();
      },
    };

    const invalidateCommandSession = () => {
      if (commandSessionRef.current === commandSession) commandSessionRef.current = null;
    };

    // ========================================================
    // SEND MESSAGE
    // ========================================================

    const send = (payload: object) => {

      if (
        disposed ||
        socket.readyState !== WebSocket.OPEN
      ) {
        return;
      }

      socket.send(JSON.stringify(payload));

    };

    // ========================================================
    // TERMINAL RESIZE
    // ========================================================

    const resize = () => {

      if (
        disposed ||
        !container.clientWidth ||
        !container.clientHeight
      ) {
        return;
      }

      fitAddon.fit();

      send({
        type: 'RESIZE',

        cols: terminal.cols,

        rows: terminal.rows,

        width: container.clientWidth,

        height: container.clientHeight,
      });

    };

    const scheduleResize = () => {

      if (disposed) return;

      cancelAnimationFrame(resizeFrame);

      resizeFrame = requestAnimationFrame(resize);

    };

    const observer = new ResizeObserver(
      scheduleResize
    );

    observer.observe(container);

    window.addEventListener(
      'resize',
      scheduleResize
    );

    // Recalculate terminal dimensions after font loading.

    void document.fonts.ready.then(() => {

      if (!disposed) {

        scheduleResize();

      }

    });

    scheduleResize();

    // ========================================================
    // NORMAL KEYBOARD AND TEXT INPUT
    // ========================================================

    const inputSubscription = terminal.onData((data) => {

      if (disposed) return;

      // Log mouse reports without logging normal keyboard input.

      if (
        DEBUG_MOUSE &&
        (
          data.startsWith('\x1b[<') ||
          data.startsWith('\x1b[M')
        )
      ) {

        console.log(
          '[SSH TERMINAL] Mouse text input',
          JSON.stringify(data)
        );

      }

      send({
        type: 'INPUT',

        data,
      });

    });

    // ========================================================
    // BINARY MOUSE INPUT
    // ========================================================

    const binarySubscription = terminal.onBinary((data) => {

      if (disposed) return;

      if (DEBUG_MOUSE) {

        console.log(
          '[SSH TERMINAL] Binary mouse input',
          Array.from(
            data,
            (character) => character.charCodeAt(0)
          )
        );

      }

      // Base64 preserves the original mouse report bytes.

      send({
        type: 'INPUT_BINARY',

        data: btoa(data),
      });

    });

    // ========================================================
    // WEBSOCKET CONNECTED
    // ========================================================

    socket.onopen = () => {

      if (disposed) return;

      commandSessionRef.current = commandSession;

      setStatus('Connected');

      scheduleResize();

      terminal.focus();

    };

    // ========================================================
    // RECEIVE TERMINAL OUTPUT
    // ========================================================

    socket.onmessage = (event) => {

      if (disposed) return;

      try {

        const message = JSON.parse(event.data);

        switch (message.type) {

          case 'OUTPUT':

            terminal.write(
              String(message.data ?? '')
            );

            break;

          case 'ERROR':

            terminal.write(
              `\r\n\x1b[31m${message.data ?? 'Unknown error'
              }\x1b[0m\r\n`
            );

            break;

        }

      } catch {

        terminal.write(
          String(event.data)
        );

      }

    };

    // ========================================================
    // WEBSOCKET ERROR
    // ========================================================

    socket.onerror = () => {

      if (disposed) return;

      invalidateCommandSession();

      setStatus('Error');

      terminal.writeln(
        '\r\n\x1b[31mWebSocket connection failed.\x1b[0m'
      );

    };

    // ========================================================
    // WEBSOCKET CLOSED
    // ========================================================

    socket.onclose = () => {

      if (disposed) return;

      invalidateCommandSession();

      setStatus((previous) =>
        previous === 'Error'
          ? 'Error'
          : 'Disconnected'
      );

    };

    // ========================================================
    // CLEANUP
    // ========================================================

    return () => {

      disposed = true;

      invalidateCommandSession();

      cancelAnimationFrame(resizeFrame);

      // Disconnect resize observer.

      observer.disconnect();

      // Remove window resize listener.

      window.removeEventListener(
        'resize',
        scheduleResize
      );

      // Remove mouse diagnostic listener.

      container.removeEventListener(
        'mousedown',
        handleMouseDown,
        true
      );

      // Dispose terminal event subscriptions.

      inputSubscription.dispose();

      binarySubscription.dispose();

      // Remove WebSocket callbacks.

      socket.onopen = null;

      socket.onmessage = null;

      socket.onerror = null;

      socket.onclose = null;

      // Close WebSocket connection.

      if (
        socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING
      ) {

        socket.close();

      }

      // Dispose terminal instance.

      terminal.dispose();

    };

  }, [machineId, attempt]);

  // ==========================================================
  // ESCAPE KEY EXITS EXPANDED MODE
  // ==========================================================

  useEffect(() => {

    const handleKeyDown = (event: KeyboardEvent) => {

      if (
        event.key === 'Escape' &&
        !event.defaultPrevented &&
        !document.querySelector('[data-slot="dialog-content"][data-state="open"]')
      ) {

        setExpanded(false);

      }

    };

    window.addEventListener(
      'keydown',
      handleKeyDown
    );

    return () => {

      window.removeEventListener(
        'keydown',
        handleKeyDown
      );

    };

  }, []);

  // ==========================================================
  // TERMINAL ACTIONS
  // ==========================================================

  const handleReconnect = () => {

    commandSessionRef.current = null;
    setAttempt((previous) => previous + 1);

  };

  const handleExpand = () => {

    setExpanded((previous) => !previous);

  };

  // ==========================================================
  // TERMINAL UI
  // ==========================================================

  return (

    <section
      className={cn(
        'flex h-full min-h-0 min-w-0 flex-col',
        'border-border bg-card overflow-hidden rounded-md border',
        expanded && 'fixed inset-3 z-50 h-auto shadow-2xl'
      )}
    >

      {/* TERMINAL TOOLBAR */}

      <header
        className="border-border bg-card flex shrink-0 flex-wrap
          items-center justify-between gap-2 border-b px-3 py-2"
      >

        {/* TERMINAL INFORMATION */}

        <div className="flex min-w-0 items-center gap-3">

          <div
            className="flex size-7 shrink-0 items-center justify-center
              rounded-md bg-emerald-50 text-emerald-600
              dark:bg-emerald-950/50 dark:text-emerald-400"
          >

            <TerminalIcon className="size-4" />

          </div>

          <span className="text-sm font-semibold">

            SSH Terminal

          </span>

          <div className="bg-border h-4 w-px" />

          <span
            role="status"
            className={cn(
              'inline-flex items-center gap-1.5',
              'text-xs font-medium',
              STATUS_COLORS[status]
            )}
          >

            <span
              className={cn(
                'size-2 rounded-full bg-current',
                status === 'Connecting' && 'animate-pulse'
              )}
            />

            {status}

          </span>

        </div>

        {/* TERMINAL ACTIONS */}

        <div className="flex flex-wrap shrink-0 items-center gap-2">

          <SingleTerminalCommandLibrary
            key={machineId}
            machineId={machineId}
            machineName={machineName}
            connected={status === 'Connected'}
            getSession={() => commandSessionRef.current}
          />

          <Button
            size="sm"
            variant="outline"
            onClick={handleReconnect}
          >

            <RefreshCw
              className={cn(
                'text-primary size-3.5',
                status === 'Connecting' && 'animate-spin'
              )}
            />

            Reconnect

          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={handleExpand}
          >

            {expanded ? (

              <Minimize2 className="size-3.5" />

            ) : (

              <Maximize2 className="size-3.5" />

            )}

            {expanded ? 'Exit Fullscreen' : 'Expand'}

          </Button>

          <Button
            size="icon"
            variant="outline"
            className="size-8"
            asChild
          >

            <a
              href={`/terminal/${encodeURIComponent(machineId)}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open terminal separately"
              title="Open terminal separately"
            >

              <ExternalLink className="size-3.5" />

            </a>

          </Button>

        </div>

      </header>

      {/* TERMINAL BODY */}

      <div
        className="relative min-h-0 min-w-0 flex-1
          overflow-hidden bg-[#0B0F17]"
      >

        <div
          ref={containerRef}
          className="absolute inset-2"
        />

      </div>

    </section>

  );

}