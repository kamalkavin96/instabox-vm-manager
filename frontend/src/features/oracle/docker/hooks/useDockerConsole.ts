import { useCallback, useEffect, useRef, useState } from 'react';
import { useOracleDockerScope } from '../services/scope';
import { getWebSocketUrl } from '@/config/apiConfig';

export type DockerConsoleMode = 'logs' | 'auto' | 'bash' | 'sh';
export type DockerConsoleStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

type Options = {
  machineId: string;
  containerId: string;
  mode: DockerConsoleMode;
  tail?: number;
  timestamps?: boolean;
  enabled: boolean;
  attempt: number;
  onOutput: (data: string, stream?: 'stdout' | 'stderr') => void;
};

export function useDockerConsole(options: Options) {
  const {tenancyId,instanceId}=useOracleDockerScope();
  const { machineId, containerId, mode, tail = 200, timestamps = true, enabled, attempt } = options;
  const output = useRef(options.onOutput);
  useEffect(() => { output.current = options.onOutput; }, [options.onOutput]);
  const socketRef = useRef<WebSocket | null>(null);
  const ready = useRef(false);
  const [status, setStatus] = useState<DockerConsoleStatus>('disconnected');
  const [error, setError] = useState('');
  const [exitCode, setExitCode] = useState<number | null>(null);
  const [connectedShell, setConnectedShell] = useState<'bash'|'sh'|null>(null);

  const send = useCallback((value: object) => {
    const socket = socketRef.current;
    if (socket?.readyState !== WebSocket.OPEN || socket.bufferedAmount > 256 * 1024 || !ready.current) return false;
    try { socket.send(JSON.stringify(value)); return true; } catch { return false; }
  }, []);
  const disconnect = useCallback(() => {
    ready.current = false;
    socketRef.current?.close();
  }, []);

  useEffect(() => {
    setError('');
    setExitCode(null);
    setConnectedShell(null);
    if (!enabled) { setStatus('disconnected'); return; }
    let disposed = false;
    let failed = false;
    let completed = false;
    setStatus('connecting');
    ready.current = false;
    if(machineId!==instanceId){setError('Invalid Oracle instance scope.');setStatus('error');return;}
    const url = getWebSocketUrl('/ws/oracle/docker?' + new URLSearchParams({tenancyId,instanceId,container:containerId,mode,tail:String(tail),timestamps:String(timestamps)}));
    let socket: WebSocket;
    try { socket = new WebSocket(url); }
    catch { setError('Unable to open WebSocket.'); setStatus('error'); return; }
    socketRef.current = socket;
    const fail = (message: string) => {
      if (disposed) return;
      failed = true;
      setError(message);
      setStatus('error');
    };
    const timeout = window.setTimeout(() => {
      if (!ready.current && !disposed) {
        fail('Connection timed out. Check VM, SSH and WebSocket proxy.');
        socket.close();
      }
    }, 45000);
    const ping = window.setInterval(() => {
      if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'PING' }));
    }, 20000);
    socket.onmessage = (event) => {
      if (disposed || typeof event.data !== 'string') return;
      let msg: { type?: string; data?: string; code?: number; stream?: string; shell?: string };
      try { msg = JSON.parse(event.data); } catch { return; }
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'CONNECTED') {
        window.clearTimeout(timeout);
        ready.current = true;
        setConnectedShell(msg.shell==='bash'||msg.shell==='sh'?msg.shell:null);
        setStatus('connected');
      } else if (msg.type === 'OUTPUT' && typeof msg.data === 'string') {
        output.current(msg.data, msg.stream === 'stderr' ? 'stderr' : 'stdout');
      } else if (msg.type === 'ERROR') {
        fail(String(msg.data || 'Docker console failed.'));
      } else if (msg.type === 'EXIT') {
        completed = true;
        ready.current = false;
        const code = typeof msg.code === 'number' ? msg.code : -1;
        setExitCode(code);
        if (code !== 0) fail(code < 0 ? 'Docker session ended without an exit status.' : 'Docker command exited with code ' + code + '. See output.');
        else if (!failed) setStatus('disconnected');
        window.clearTimeout(timeout);
      }
    };
    socket.onerror = () => fail('Unable to open or maintain the Docker WebSocket. Check backend and proxy.');
    socket.onclose = () => {
      if (disposed) return;
      ready.current = false;
      window.clearTimeout(timeout);
      window.clearInterval(ping);
      if (!failed && !completed) {
        setStatus('disconnected');
      }
    };
    return () => {
      disposed = true;
      ready.current = false;
      window.clearTimeout(timeout);
      window.clearInterval(ping);
      socket.onmessage = socket.onclose = socket.onerror = null;
      if (socket.readyState < WebSocket.CLOSING) socket.close();
      if (socketRef.current === socket) socketRef.current = null;
    };
  }, [tenancyId, instanceId, machineId, containerId, mode, tail, timestamps, enabled, attempt]);

  return { status, error, exitCode, connectedShell, send, disconnect };
}
