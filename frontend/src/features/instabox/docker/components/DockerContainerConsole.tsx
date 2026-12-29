import { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, Copy, Eraser, FileText, Maximize2, Minimize2, RotateCw, Square, Terminal as TerminalIcon } from 'lucide-react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { MachineParentLink } from '../../components/ParentReference';

import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import DockerLiveLogs from './DockerLiveLogs';
import { useDockerConsole } from '../hooks/useDockerConsole';
import type { DockerConsoleStatus, DockerConsoleUser } from '../hooks/useDockerConsole';
import type { DockerManagementTarget } from '../types/docker.types';
import { INSTABOX_TERMINAL_THEME, INSTABOX_TERMINAL_FONT, INSTABOX_TERMINAL_LINE_HEIGHT } from '../../ssh/utils/terminalTheme';

const MAX_TERMINAL_QUEUE = 1_000_000;
async function copy(value: string, label: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success(label);
  } catch { toast.error('Clipboard unavailable'); }
}
type Props = { target: DockerManagementTarget; onClose: () => void };

function ConsoleStatus({ status, logs }: { status: DockerConsoleStatus; logs: boolean }) {
  const label = status === 'connected' ? (logs ? 'Live' : 'Connected')
    : status === 'connecting' ? 'Connecting' : status === 'error' ? 'Error' : 'Disconnected';
  const color = status === 'connected' ? 'bg-emerald-500' : status === 'connecting'
    ? 'bg-amber-500 animate-pulse' : status === 'error' ? 'bg-red-500' : 'bg-muted-foreground';
  return <Badge variant="outline" role="status" className="gap-1.5 whitespace-nowrap"><span className={'size-1.5 rounded-full ' + color} />{label}</Badge>;
}

function ContainerShell({ machineId, containerId }: { machineId: string; containerId: string }) {
  const [shell, setShell] = useState<'bash' | 'sh'>('bash');
  const [user, setUser] = useState<DockerConsoleUser>('default');
  // Opening a terminal requests a default-user session. Root remains opt-in:
  // changing either selector disables the connection until Connect is pressed.
  const [enabled, setEnabled] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const host = useRef<HTMLDivElement>(null);
  const term = useRef<Terminal | null>(null);
  const fitNow = useRef<(() => void) | null>(null);
  const pending = useRef(0);
  const overload = useRef(false);
  const stopOverload = useRef<(() => void) | null>(null);
  const [overloaded, setOverloaded] = useState(false);
  const onOutput = useCallback((data: string) => {
    const instance = term.current;
    if (!instance || overload.current) return;
    if (pending.current + data.length > MAX_TERMINAL_QUEUE) {
      overload.current = true;
      setOverloaded(true);
      stopOverload.current?.();
      return;
    }
    pending.current += data.length;
    instance.write(data, () => { if (term.current === instance) pending.current = Math.max(0, pending.current - data.length); });
  }, []);
  const { status, error, exitCode, send, disconnect } = useDockerConsole({
    machineId, containerId, mode: shell, user, enabled, attempt, onOutput,
  });
  useEffect(() => { stopOverload.current = disconnect; }, [disconnect]);
  const active = !overloaded && (status === 'connecting' || status === 'connected');

  useEffect(() => {
    if (!host.current) return;
    const element = host.current;
    const terminal = new Terminal({
      cursorBlink: true,
      cursorStyle: 'block',
      fontSize: 13,
      scrollback: 3000,
      fontFamily: INSTABOX_TERMINAL_FONT,
      lineHeight: INSTABOX_TERMINAL_LINE_HEIGHT,
      allowTransparency: false,
      theme: { ...INSTABOX_TERMINAL_THEME },
    });
    const fit = new FitAddon();
    terminal.loadAddon(fit);
    terminal.open(element);
    term.current = terminal;
    pending.current = 0;
    let frame = 0;
    let lastSize = '';
    const resize = () => {
      if (element.clientWidth < 20 || element.clientHeight < 20) return;
      try { fit.fit(); } catch { return; }
      const key = terminal.cols + ':' + terminal.rows;
      if (key !== lastSize && send({ type: 'RESIZE', cols: terminal.cols, rows: terminal.rows })) lastSize = key;
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(resize); };
    fitNow.current = () => { lastSize = ''; schedule(); };
    const observer = new ResizeObserver(schedule);
    observer.observe(element);
    const data = terminal.onData((value) => {
      const chunks = Array.from(value);
      for (let i = 0; i < chunks.length; i += 2048) {
        if (!send({ type: 'INPUT', data: chunks.slice(i, i + 2048).join('') })) {
          toast.warning('Input could not be sent. Check the connection.');
          break;
        }
      }
    });
    schedule();
    return () => {
      cancelAnimationFrame(frame); observer.disconnect(); data.dispose();
      terminal.dispose(); term.current = null; fitNow.current = null;
    };
  }, [send]);
  useEffect(() => {
    if (status === 'connected') { fitNow.current?.(); term.current?.focus(); }
  }, [status, attempt]);

  const connect = () => {
    overload.current = false;
    setOverloaded(false);
    term.current?.reset();
    setEnabled(true);
    setAttempt(n => n + 1);
  };
  return <>
    <div className="flex shrink-0 flex-wrap items-center gap-2">
      <ConsoleStatus status={overloaded ? 'error' : status} logs={false} />
      <label className="flex items-center gap-1.5 text-xs">Shell
        <select className="h-8 rounded-md border bg-background px-2 text-xs" value={shell} disabled={active}
          onChange={e => { setEnabled(false); setShell(e.target.value as 'bash' | 'sh'); }}>
          <option value="bash">/bin/bash</option><option value="sh">/bin/sh</option>
        </select>
      </label>
      <label className="flex items-center gap-1.5 text-xs">User
        <select className="h-8 rounded-md border bg-background px-2 text-xs" value={user} disabled={active}
          onChange={e => { setEnabled(false); setUser(e.target.value as DockerConsoleUser); }}>
          <option value="default">Container default</option><option value="root">Root (UID 0)</option>
        </select>
      </label>
      <Button size="sm" variant="outline" onClick={active ? () => setEnabled(false) : connect}>
        {active ? <Square className="size-3.5" /> : <RotateCw className="size-3.5" />}
        {active ? 'Disconnect' : user === 'root' ? 'Connect as root' : 'Connect'}
      </Button>
      {user === 'root' && <Badge variant="outline" className="border-amber-500/50 text-amber-600 dark:text-amber-400">Root session</Badge>}
      <Button size="sm" variant="ghost" className="ml-auto" onClick={() => term.current?.clear()}><Eraser className="size-4" />Clear</Button>
      <Button size="sm" variant="ghost" onClick={() => {
        const selected = term.current?.getSelection() ?? '';
        if (selected) void copy(selected, 'Selection copied');
      }}><Copy className="size-4" />Copy selection</Button>
    </div>
    {(error || overloaded) && <p role="alert" className="shrink-0 text-xs text-destructive">{overloaded ? 'Terminal output exceeded the display queue. Reconnect to continue.' : error}</p>}
    <div className="relative min-h-0 flex-1 overflow-hidden rounded-lg border border-[#29394b] bg-[#0b1019]"
      style={{ backgroundColor: INSTABOX_TERMINAL_THEME.background, color: INSTABOX_TERMINAL_THEME.foreground, colorScheme: 'dark' }}>
      <div className="absolute inset-2 overflow-hidden" ref={host}
        style={{ backgroundColor: INSTABOX_TERMINAL_THEME.background, colorScheme: 'dark' }}
        aria-label="Interactive container terminal" />
    </div>
    <div className="flex shrink-0 justify-between gap-2 text-xs text-muted-foreground">
      <span>{exitCode !== null && exitCode !== 0 && shell === 'bash'
        ? 'If Bash is missing, select /bin/sh and connect.'
        : user === 'root' ? 'Root runs inside the selected container (UID/GID 0). Verify with id -u. Disconnect before switching user.'
        : 'Commands run as the container default user. Ctrl+C interrupts; switching tabs closes the shell.'}</span>
      {exitCode !== null && <span>Exit: {exitCode < 0 ? 'unknown' : exitCode}</span>}
    </div>
  </>;
}

export default function DockerContainerConsole({ target, onClose }: Readonly<Props>) {
  const [mode, setMode] = useState<'logs' | 'terminal'>(target.action === 'terminal' ? 'terminal' : 'logs');
  const [maximized, setMaximized] = useState(false);
  const valid = Boolean(target.machineId && target.resourceId && /^[a-f0-9]{64}$/.test(target.resourceId));
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className={'flex min-h-0 flex-col gap-2 overflow-hidden p-3 ' +
      (maximized ? 'h-[94dvh] w-[96vw] max-w-[96vw] sm:max-w-[96vw]' : 'h-[88dvh] w-[calc(100%-2rem)] max-w-[84rem] sm:max-w-[84rem]')}
      onInteractOutside={e => e.preventDefault()} onEscapeKeyDown={e => { if (mode === 'terminal') e.preventDefault(); }}>
      <DialogHeader className="shrink-0 pr-8">
        <DialogTitle className="flex items-center gap-2"><Activity className="size-4 text-primary" />Container console</DialogTitle>
        <DialogDescription title={target.resourceId} className="truncate">{target.label || target.resourceId}</DialogDescription>
        <MachineParentLink id={target.machineId} name={target.machineName} beforeNavigate={() => { if (!window.confirm('Close the current Docker console?')) return false; onClose(); return true; }} />
      </DialogHeader>
      <div className="flex shrink-0 items-center gap-1 border-b pb-1">
        <div className="flex flex-1 gap-1 rounded-md bg-muted p-1">
          <Button size="sm" variant={mode === 'logs' ? 'secondary' : 'ghost'} className="flex-1" onClick={() => setMode('logs')}><FileText className="size-4" />Live logs</Button>
          <Button size="sm" variant={mode === 'terminal' ? 'secondary' : 'ghost'} className="flex-1" onClick={() => setMode('terminal')}><TerminalIcon className="size-4" />Terminal</Button>
        </div>
        <Button size="icon" variant="ghost" aria-label={maximized ? 'Restore console' : 'Maximize console'} onClick={() => setMaximized(v => !v)}>
          {maximized ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
        </Button>
      </div>
      {!valid ? <p role="alert" className="text-sm text-destructive">Full container and VM IDs are required. Sync Docker inventory and try again.</p>
        : mode === 'logs' ? <DockerLiveLogs machineId={target.machineId!} containerId={target.resourceId!} />
        : <ContainerShell machineId={target.machineId!} containerId={target.resourceId!} />}
    </DialogContent>
  </Dialog>;
}
