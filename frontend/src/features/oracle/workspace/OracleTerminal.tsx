import { useEffect, useRef, useState } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { getWebSocketUrl } from '@/config/apiConfig';
import { Button } from '@/components/ui/button';
import { Maximize2, RefreshCw, Unplug, Copy, ClipboardPaste, Trash2, Terminal as TerminalIcon } from 'lucide-react';
import SshAccess from './SshAccess';

function TerminalSession({tenancyId,instanceId}:{tenancyId:string;instanceId:string}) {
  const root=useRef<HTMLDivElement>(null);
  const container=useRef<HTMLDivElement>(null);
  const [connected,setConnected]=useState(true);
  const [attempt,setAttempt]=useState(0);
  const [status,setStatus]=useState('Connecting');
  const terminalRef=useRef<Terminal|null>(null);
  const socketRef=useRef<WebSocket|null>(null);
  useEffect(()=>{
    if(!connected||!container.current)return;
    const terminal=new Terminal({cursorBlink:true,scrollback:3000,fontSize:13,theme:{background:'#101216',foreground:'#e4e5e7'},allowProposedApi:false});
    const fit=new FitAddon();terminal.loadAddon(fit);terminal.open(container.current);terminalRef.current=terminal;
    const ws=new WebSocket(getWebSocketUrl('/ws/oracle/terminal?'+new URLSearchParams({tenancyId,instanceId})));
    ws.binaryType='arraybuffer';socketRef.current=ws;
    let ready=false;
    const resize=()=>{try{fit.fit();if(ready&&ws.readyState===WebSocket.OPEN)ws.send(`RESIZE ${terminal.cols} ${terminal.rows}`);}catch{/* container may be hidden */}};
    const observer=new ResizeObserver(resize);observer.observe(container.current);resize();
    const input=terminal.onData(data=>{if(ready&&ws.readyState===WebSocket.OPEN&&ws.bufferedAmount<1024*1024)ws.send(new TextEncoder().encode(data));});
    const binary=terminal.onBinary(data=>{if(ready&&ws.readyState===WebSocket.OPEN)ws.send(Uint8Array.from(data,c=>c.charCodeAt(0)));});
    ws.onmessage=e=>{
      if(typeof e.data==='string'){
        if(e.data==='READY'){ready=true;setStatus('Connected');resize();terminal.focus();}
        else {setStatus('Error');terminal.writeln('\r\n'+e.data);}
      }else terminal.write(new Uint8Array(e.data as ArrayBuffer));
    };
    ws.onerror=()=>{setStatus('Error');terminal.writeln('\r\nWebSocket connection failed. Check administrator access and proxy configuration.');};
    ws.onclose=()=>{ready=false;setStatus(old=>old==='Error'?old:'Disconnected');};
    setStatus('Connecting');
    return ()=>{ws.onmessage=null;ws.onerror=null;ws.onclose=null;ws.close();observer.disconnect();input.dispose();binary.dispose();terminalRef.current=null;socketRef.current=null;terminal.dispose();};
  },[tenancyId,instanceId,connected,attempt]);
  return <div ref={root} className="oracle-terminal group flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border bg-[#101216] text-gray-200 fullscreen:h-screen">
    <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-white/10 p-1"><TerminalIcon className="size-4 text-sky-400"/><span className="mr-auto text-xs flex items-center gap-2"><span className={`size-2 rounded-full ${connected&&status==='Connected'?'bg-emerald-400':status==='Error'?'bg-red-400':'bg-amber-400'}`}/>{connected?status:'Disconnected'}</span>
      <Button size="icon-sm" variant="ghost" aria-label="Copy selection" onClick={()=>{const selection=terminalRef.current?.getSelection();if(selection)void navigator.clipboard.writeText(selection).catch(()=>undefined);}}><Copy className="size-4"/></Button>
      <Button size="icon-sm" variant="ghost" aria-label="Paste into terminal" disabled={status!=='Connected'||!connected} onClick={()=>void navigator.clipboard.readText().then(value=>{if(value&&(!/[\r\n]/.test(value)||window.confirm('Paste multiline text into the active terminal?'))&&socketRef.current?.readyState===WebSocket.OPEN){if(value.length<=16000)socketRef.current.send(new TextEncoder().encode(value));}}).catch(()=>undefined)}><ClipboardPaste className="size-4"/></Button>
      <Button size="icon-sm" variant="ghost" aria-label="Clear terminal view" onClick={()=>terminalRef.current?.clear()}><Trash2 className="size-4"/></Button>
      <Button size="sm" variant="ghost" onClick={()=>{setConnected(true);setAttempt(x=>x+1)}}><RefreshCw className="size-3.5"/>Reconnect</Button>
      <Button size="sm" variant="ghost" onClick={()=>setConnected(false)}><Unplug className="size-3.5"/>Disconnect</Button>
      <Button size="icon-sm" variant="ghost" aria-label="Toggle fullscreen" onClick={()=>void (document.fullscreenElement?document.exitFullscreen():root.current?.requestFullscreen())}><Maximize2 className="size-4"/></Button>
    </div><div ref={container} className="min-h-0 flex-1 p-1"/></div>;
}
export default function OracleTerminal(props:{tenancyId:string;instanceId:string}) {
  return <SshAccess {...props} compact><TerminalSession key={props.instanceId} {...props}/></SshAccess>;
}
