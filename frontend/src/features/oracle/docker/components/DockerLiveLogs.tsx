import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Copy, Download, Eraser, Play, Square, Search, WrapText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { useDockerConsole } from '../hooks/useDockerConsole';
import { DockerLogBuffer, getLogLevel } from '../utils/dockerLogBuffer';
import type { LogLine, LogLevel, LogSource } from '../utils/dockerLogBuffer';
import { saveFileBlob } from '@/features/instabox/filemanager/utils/fileManager.utils';

const colors: Record<LogLevel,string> = { TRACE:'#a5adb9', DEBUG:'#93a8f3', INFO:'#86cf91', WARN:'#e7bd71', ERROR:'#ff8585', FATAL:'#f79cc5', OTHER:'#93a1b3' };
const tokenColors: Partial<Record<string, string>> = { ...colors, WARNING: colors.WARN, CRITICAL: colors.FATAL };
const tokens = /(\b(?:TRACE|DEBUG|INFO|WARN(?:ING)?|ERROR|FATAL|CRITICAL)\b|\b\d{4}-\d\d-\d\d[T ]\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)?|\b(?:true|false|null)\b|\b\d+(?:\.\d+)?\b)/gi;
function highlight(value:string, query:string) {
  if (!query) return value;
  const lower=value.toLowerCase(), needle=query.toLowerCase();
  const parts=[]; let from=0, index=lower.indexOf(needle);
  while(index!==-1){parts.push(value.slice(from,index),<mark key={index} className="rounded-sm bg-amber-300 text-slate-950">{value.slice(index,index+query.length)}</mark>);from=index+query.length;index=lower.indexOf(needle,from);}
  parts.push(value.slice(from));return parts;
}
function LogText({line,query}:{line:LogLine;query:string}){
  return <>{line.spans.map((span,index)=><span key={index} style={{color:span.color,fontWeight:span.bold?'bold':undefined,fontStyle:span.italic?'italic':undefined,textDecoration:span.underline?'underline':undefined}}>
    {span.color?highlight(span.text,query):span.text.split(tokens).map((part,i)=>{
      const color=i%2===0?undefined:tokenColors[part.toUpperCase()]??(/^\d{4}-/.test(part)?'#7eb3c9':'#d6acec');
      return <span key={i} style={{color}}>{highlight(part,query)}</span>;
    })}
  </span>)}{line.clipped&&<span className="text-amber-300"> [line truncated]</span>}</>;
}

export default function DockerLiveLogs({machineId,containerId}:{machineId:string;containerId:string}){
  const buffer=useRef(new DockerLogBuffer());
  const changed=useRef(false);
  const [snapshot,setSnapshot]=useState(()=>buffer.current.snapshot());
  const [enabled,setEnabled]=useState(true),[attempt,setAttempt]=useState(0);
  const [tail,setTail]=useState(200),[timestamps,setTimestamps]=useState(true);
  const [auto,setAuto]=useState(true),[wrap,setWrap]=useState(false);
  const [query,setQuery]=useState(''),[level,setLevel]=useState<LogLevel|'ALL'>('ALL'),[source,setSource]=useState<LogSource|'ALL'>('ALL');
  const viewport=useRef<HTMLDivElement>(null);
  const output=useCallback((data:string,stream?:LogSource)=>{buffer.current.push(data,stream);changed.current=true;},[]);
  const {status,error,exitCode}=useDockerConsole({machineId,containerId,mode:'logs',tail,timestamps,enabled,attempt,onOutput:output});
  const active=status==='connected'||status==='connecting';
  useEffect(()=>{const timer=window.setInterval(()=>{if(changed.current){changed.current=false;setSnapshot(buffer.current.snapshot());}},120);return()=>window.clearInterval(timer);},[]);
  const lines=useMemo(()=>snapshot.lines.map(line=>({line,level:getLogLevel(line.text)})).filter(r=>(level==='ALL'||r.level===level)&&(source==='ALL'||r.line.source===source)&&(!query||r.line.text.toLowerCase().includes(query.toLowerCase()))),[snapshot,query,level,source]);
  const virtual=useVirtualizer({count:lines.length,getScrollElement:()=>viewport.current,estimateSize:()=>22,getItemKey:i=>lines[i].line.id,overscan:16});
  useEffect(()=>{virtual.measure();},[wrap,virtual]);
  useEffect(()=>{if(auto&&lines.length){const frame=requestAnimationFrame(()=>virtual.scrollToIndex(lines.length-1,{align:'end'}));return()=>cancelAnimationFrame(frame);}},[lines,auto,virtual,wrap]);
  const clear=()=>{buffer.current.reset();changed.current=false;setSnapshot(buffer.current.snapshot());};
  const start=()=>{clear();setEnabled(true);setAttempt(a=>a+1);setAuto(true);};
  const plain=()=>buffer.current.plain();
  const button='h-7 px-2 text-xs';
  const select='h-7 rounded-md border bg-background px-2 text-xs';
  return <>
    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
      <span className={'flex items-center gap-1.5 rounded border px-2 py-1 text-xs '+(status==='connected'?'text-emerald-500':status==='error'?'text-destructive':'text-muted-foreground')}><span className={'size-1.5 rounded-full '+(status==='connected'?'bg-emerald-500':status==='connecting'?'animate-pulse bg-amber-500':'bg-current')}/>{status==='connected'?'Live':status==='connecting'?'Connecting':status==='error'?'Error':'Offline'}</span>
      <Button className={button} size="sm" variant="outline" onClick={active?()=>setEnabled(false):start}>{active?<Square className="size-3.5"/>:<Play className="size-3.5"/>}{active?'Stop':'Follow'}</Button>
      <div className="relative min-w-36 flex-1"><Search className="absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"/><Input className="h-7 pl-7 text-xs" aria-label="Search logs" placeholder="Search logs…" value={query} onChange={e=>setQuery(e.target.value)}/></div>
      <select className={select} aria-label="Log level" value={level} onChange={e=>setLevel(e.target.value as LogLevel|'ALL')}><option value="ALL">All levels</option>{Object.keys(colors).map(v=><option key={v}>{v}</option>)}</select>
      <select className={select} aria-label="Log stream" value={source} onChange={e=>setSource(e.target.value as LogSource|'ALL')}><option value="ALL">All streams</option><option value="stdout">stdout</option><option value="stderr">stderr</option></select>
      <select className={select} aria-label="Tail lines" value={tail} disabled={active} onChange={e=>{setEnabled(false);clear();setTail(Number(e.target.value));}}>{[0,100,200,500,1000].map(n=><option key={n} value={n}>{n===0?'New only':n+' tail'}</option>)}</select>
      <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={timestamps} disabled={active} onChange={e=>{setEnabled(false);setTimestamps(e.target.checked);}}/>Time</label>
      <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/>Follow tail</label>
      <Button size="icon" variant={wrap?'secondary':'ghost'} className="size-7" aria-label="Toggle word wrap" title="Toggle word wrap" aria-pressed={wrap} onClick={()=>setWrap(v=>!v)}><WrapText className="size-4"/></Button>
      <Button size="icon" variant="ghost" className="size-7" aria-label="Clear logs" title="Clear viewer" onClick={clear}><Eraser className="size-4"/></Button>
      <Button size="icon" variant="ghost" className="size-7" aria-label="Copy all retained logs" title="Copy all retained logs" onClick={()=>void navigator.clipboard.writeText(plain()).then(()=>toast.success('Logs copied')).catch(()=>toast.error('Clipboard unavailable'))}><Copy className="size-4"/></Button>
      <Button size="icon" variant="ghost" className="size-7" aria-label="Download all retained logs" title="Download all retained logs" onClick={()=>saveFileBlob(new Blob([plain()],{type:'text/plain;charset=utf-8'}),'container-'+containerId.slice(0,12)+'.log')}><Download className="size-4"/></Button>
    </div>
    {error&&<p role="alert" className="shrink-0 text-xs text-destructive">{error}</p>}
    <div ref={viewport} tabIndex={0} aria-label="Container log output" onWheel={e=>{if(e.deltaY<0)setAuto(false);}} className="min-h-0 flex-1 overflow-auto rounded-md border border-[#303b49] bg-[#111722] font-mono text-[12px] text-[#dbe4ef]">
      {lines.length===0?<div className="p-3 text-[#93a1b3]">{snapshot.lines.length?'No matching output.':active?'Waiting for logs…':'No log output.'}</div>:<div className="relative min-w-full" style={{height:virtual.getTotalSize()}}>
        {virtual.getVirtualItems().map(row=>{const entry=lines[row.index];if(!entry)return null;const {line,level:severity}=entry;return <div key={line.id} data-index={row.index} ref={virtual.measureElement} style={{transform:'translateY('+row.start+'px)'}} className={'absolute left-0 top-0 flex min-w-full items-start border-l-2 pr-3 hover:bg-[#202a38] '+(wrap?'w-full':'w-max')} >
          <span className="w-14 shrink-0 select-none px-2 text-right leading-[22px] text-[#748396]">{line.id}</span>
          <span className="w-14 shrink-0 select-none px-1 leading-[22px]" style={{color:colors[severity]}}>{severity==='OTHER'?(line.source==='stderr'?'ERR OUT':'OUT'):severity}</span>
          <span className={'min-w-0 flex-1 leading-[22px] '+(wrap?'whitespace-pre-wrap break-all':'whitespace-pre')}><LogText line={line} query={query}/>{!line.text?'\u00a0':''}</span>
        </div>;})}
      </div>}
    </div>
    <div className="flex shrink-0 flex-wrap justify-between gap-1 text-[11px] text-muted-foreground"><span>{lines.length.toLocaleString()} / {snapshot.lines.length.toLocaleString()} lines · {auto?'Following tail':'Scroll paused'}{snapshot.truncated?' · Older or oversized output discarded':''}</span><span>{exitCode!==null?'Exit: '+(exitCode<0?'unknown':exitCode):'stdout / stderr'} · 5,000 lines / 500k characters</span></div>
  </>;
}
