import { useCallback,useEffect,useMemo,useRef,useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2,Play,RefreshCw,Maximize2,Minimize2,EyeOff,Plus,Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { renderRequest,errorMessage } from '../common/api';
import { displayLabel } from '../common/types';
import type { Operation,RenderResource } from '../common/types';
import { Field,useRefreshRender,CopyText,Empty,DetailRow,selectClass } from './shared';

const stringify=(v:unknown)=>JSON.stringify(v,null,2)??'null';
const asObject=(v:unknown):Record<string,unknown>|null=>typeof v==='object'&&v!==null&&!Array.isArray(v)?v as Record<string,unknown>:null;
function flatten(v:unknown,prefix='',depth=0):{key:string;value:string}[]{
  if(depth>6)return [];
  if(typeof v==='string'||typeof v==='number'||typeof v==='boolean')return [{key:prefix,value:String(v)}];
  const o=asObject(v);
  if(o)return Object.entries(o).flatMap(([k,value])=>flatten(value,prefix?prefix+'.'+k:k,depth+1));
  if(Array.isArray(v))return v.flatMap((value,i)=>flatten(value,prefix+'['+i+']',depth+1));
  return [];
}
function series(v:unknown,depth=0):number[]{
  if(depth>8)return [];
  if(Array.isArray(v)){
    if(v.length>0&&v.every(x=>Array.isArray(x)&&x.length>=2&&Number.isFinite(Number(x[1]))))return v.map(x=>Number((x as unknown[])[1]));
    if(v.length>0&&v.every(x=>asObject(x)&&typeof asObject(x)?.value==='number'))return v.map(x=>Number(asObject(x)?.value));
    for(const x of v){const child=series(x,depth+1);if(child.length)return child;}
  }
  const o=asObject(v);if(o)for(const child of Object.values(o)){const found=series(child,depth+1);if(found.length)return found;}
  return [];
}
function unwrapRow(v:unknown):Record<string,unknown>|null{
  const row=asObject(v);if(!row)return null;const entries=Object.entries(row).filter(([k])=>k!=='cursor');
  if(entries.length===1&&asObject(entries[0][1]))return asObject(entries[0][1]);return Object.fromEntries(entries);
}
function Cell({value}:{value:unknown}){
  if(value===null||value===undefined)return <span className="text-muted-foreground">—</span>;
  if(typeof value==='string')return value.length>28?<CopyText value={value}/>:<span className="break-all">{value||'—'}</span>;
  if(typeof value==='number'||typeof value==='boolean')return <span>{String(value)}</span>;
  if(Array.isArray(value)&&value.every(x=>typeof x!=='object'))return <span className="break-words">{value.map(String).join(', ')||'—'}</span>;
  return <details className="text-xs"><summary>Details</summary><StructuredData value={value}/></details>;
}
export function StructuredData({value}:{value:unknown}){
  if(Array.isArray(value)){
    if(value.length===0)return <Empty>No records found.</Empty>;
    const rows=value.map(unwrapRow);if(rows.every(x=>x!==null)){
      const records=rows as Record<string,unknown>[];
      const all=Array.from(new Set(records.flatMap(x=>Object.keys(x))));
      const prioritized=['name','email','role','id','status','state','type','createdAt','updatedAt'];
      const cols=[...prioritized.filter(k=>all.includes(k)),...all.filter(k=>!prioritized.includes(k))].slice(0,8);
      return <div className="overflow-auto border rounded-md"><table className="text-sm text-left w-full"><thead className="bg-muted/50"><tr>{cols.map(k=><th key={k} className="px-3 py-2 whitespace-nowrap">{displayLabel(k)}</th>)}{all.length>cols.length&&<th className="px-3 py-2">More</th>}</tr></thead><tbody>{records.map((row,i)=><tr key={i} className="border-t">{cols.map(k=><td key={k} className="px-3 py-2 min-w-24 max-w-72"><Cell value={row[k]}/></td>)}{all.length>cols.length&&<td className="px-3 py-2"><details><summary>Details</summary><StructuredData value={Object.fromEntries(Object.entries(row).filter(([k])=>!cols.includes(k)))}/></details></td>}</tr>)}</tbody></table></div>;
    }
    return <div className="space-y-2">{value.map((x,i)=><div key={i} className="border rounded-md p-2"><Cell value={x}/></div>)}</div>;
  }
  const data=asObject(value);
  if(!data)return <Cell value={value}/>;
  if(!Object.keys(data).length)return <Empty>No additional details.</Empty>;
  return <div className="border rounded-md">{Object.entries(data).filter(([k])=>k!=='cursor').map(([k,v])=><DetailRow key={k} label={displayLabel(k)}><Cell value={v}/></DetailRow>)}</div>;
}
function DataView({value,group}:{value:unknown;group:string}){
  const [query,setQuery]=useState('');const data=asObject(value);const logs=group==='Logs'&&Array.isArray(data?.logs)?data.logs:null;const points=group==='Metrics'?series(value).slice(-120):[];const rows=group==='Connection'?flatten(value):[];
  const filtered=Array.isArray(value)?value.filter(x=>stringify(x).toLowerCase().includes(query.toLowerCase())):value;
  return <div className="space-y-3">
    {points.length>0&&<div className="rounded-md border p-3 space-y-2"><div className="flex items-center justify-between text-sm"><span>Metric samples</span><span className="font-mono text-cyan-500">Latest: {points[points.length-1]?.toFixed(2)}</span></div><div className="h-28 flex items-end gap-px bg-muted/30 rounded p-2">{points.map((n,i)=><div key={i} title={String(n)} className="flex-1 min-w-px bg-cyan-500/70 rounded-t-sm" style={{height:Math.max(1,Math.abs(n)/(Math.max(1,...points.map(Math.abs)))*100)+'%'}}/>)}</div></div>}
    {(logs||Array.isArray(value))&&<Input className="max-w-xs" placeholder="Search retrieved rows" value={query} onChange={e=>setQuery(e.target.value)}/>}
    {logs?<div className="rounded-md border bg-zinc-950 text-zinc-100 font-mono text-xs max-h-[58vh] overflow-auto p-3 space-y-1">{logs.filter(x=>stringify(x).toLowerCase().includes(query.toLowerCase())).map((line,i)=>{const o=asObject(line);return <div key={i} className="whitespace-pre-wrap break-all"><span className="text-zinc-400">{String(o?.timestamp||'')}</span> {String(o?.message||line)}</div>;})}</div>:rows.length?<div className="border rounded-md">{rows.map(row=><DetailRow key={row.key} label={displayLabel(row.key)}><CopyText value={row.value}/></DetailRow>)}</div>:<StructuredData value={filtered}/>}
  </div>;
}
const extraTemplates:Record<string,unknown>={'50':{restoreName:'',restoreTime:''},'56':{username:''},'102':{endpoint:'',token:''}};
const arrayTemplates:Record<string,Record<string,unknown>>={'27':{key:'',value:''},'31':{name:'',content:''},'33':{path:'/*',name:'',value:''},'34':{path:'/*',name:'',value:''},'37':{source:'',destination:'',type:'redirect'},'38':{source:'',destination:'',type:'redirect'}};
const choices:Record<string,string[]>={clearCache:['do_not_clear','clear'],role:['WORKSPACE_VIEWER','WORKSPACE_CONTRIBUTOR','WORKSPACE_BILLING','DEVELOPER','ADMIN'],notificationsToSend:['failure','all','none'],preview:['drop','include'],type:['redirect','rewrite']};
function StructuredForm({value,onChange,operation,fieldName=''}:{value:unknown;onChange:(v:unknown)=>void;operation:Operation;fieldName?:string}){
  if(Array.isArray(value))return <div className="space-y-2">{value.map((item,i)=><div key={i} className="border rounded-md p-2 space-y-2"><div className="flex justify-end"><Button size="sm" variant="ghost" onClick={()=>onChange(value.filter((_,j)=>i!==j))}><Trash2 size={14}/> Remove row</Button></div><StructuredForm value={item} onChange={v=>onChange(value.map((x,j)=>i===j?v:x))} operation={operation}/></div>)}<Button size="sm" variant="outline" onClick={()=>onChange([...value,{...(arrayTemplates[operation.id]||{name:'',value:''})}])}><Plus size={14}/> Add row</Button></div>;
  const obj=asObject(value);
  if(obj)return <div className="grid sm:grid-cols-2 gap-3">{Object.entries(obj).map(([k,v])=><div key={k} className={typeof v==='object'?'sm:col-span-2 space-y-2 border rounded-md p-2':''}>{typeof v==='object'&&<div className="font-medium text-sm">{displayLabel(k)}</div>}<StructuredForm value={v} operation={operation} fieldName={k} onChange={next=>onChange({...obj,[k]:next})}/></div>)}</div>;
  return <Field label={displayLabel(fieldName)}>{typeof value==='boolean'?<input type="checkbox" className="w-4 h-4" checked={value} onChange={e=>onChange(e.target.checked)}/>:choices[fieldName]?<select className={selectClass} value={String(value)} onChange={e=>onChange(e.target.value)}>{choices[fieldName].map(x=><option key={x}>{x}</option>)}</select>:<Input type={typeof value==='number'?'number':/token|password|secret|value|content/i.test(fieldName)&&operation.sensitive?'password':'text'} value={String(value??'')} onChange={e=>onChange(typeof value==='number'?Number(e.target.value):e.target.value)}/>}</Field>;
}
export default function OperationPanel({resource,operations,group}:{resource:RenderResource;operations:Operation[];group:string}){
  const available=operations.filter(o=>o.group===group);
  const [selected,setSelected]=useState(available[0]?.id||'');
  const op=available.find(x=>x.id===selected)||available[0];
  if(!op)return <Empty>No supported operations for this service type.</Empty>;
  return <div className="space-y-3"><div className="flex flex-wrap gap-2">{available.map(o=><Button key={o.id} size="sm" variant={o.id===op.id?'secondary':'outline'} onClick={()=>setSelected(o.id)}>{o.label}</Button>)}</div><OperationForm key={resource.id+':'+op.id} resource={resource} operation={op}/></div>;
}
function OperationForm({resource:r,operation:o}:{resource:RenderResource;operation:Operation}){
  const [body,setBody]=useState<unknown>(()=>extraTemplates[o.id]??(o.template?JSON.parse(o.template):undefined));
  const [child,setChild]=useState('');
  const [query,setQuery]=useState<Record<string,string>>({});
  const [confirm,setConfirm]=useState('');
  const [ack,setAck]=useState(false);
  const [data,setData]=useState<unknown>(undefined);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [live,setLive]=useState(false);
  const [expanded,setExpanded]=useState(false);
  const [hidden,setHidden]=useState(false);
  const active=useRef<AbortController|null>(null);
  const refresh=useRefreshRender();
  const refreshRef=useRef(refresh);refreshRef.current=refresh;
  const read=o.method==='GET';
  const keys=useMemo(()=>o.queryKeys.split(',').filter(Boolean),[o.queryKeys]);
  const execute=useCallback(async(params?:Record<string,string>)=>{
    if(active.current)return;
    const controller=new AbortController();active.current=controller;setBusy(true);setError('');setHidden(false);
    try{
      const requestBody=o.template?body:undefined;
      const result=await renderRequest<unknown>('/resources/'+r.id+'/operations/'+o.id,'POST',{body:requestBody,childId:child||null,query:Object.fromEntries(Object.entries(params||query).filter(([,v])=>v.trim())),confirmation:o.dangerous?confirm:'CONFIRM'},controller.signal);
      if(controller.signal.aborted)return;setData(result);
      if(!read){toast.success('Render accepted the operation');refreshRef.current();setAck(false);setConfirm('');}
    }catch(e){if(!controller.signal.aborted){setError(errorMessage(e));setLive(false);}}finally{if(active.current===controller){active.current=null;if(!controller.signal.aborted)setBusy(false);}}
  },[r.id,o.id,o.template,o.dangerous,body,child,query,confirm,read]);
  useEffect(()=>()=>{active.current?.abort();active.current=null;},[]);
  const auto=read&&!o.sensitive&&!o.child;
  const initialRead=useRef(execute);initialRead.current=execute;
  useEffect(()=>{if(auto)void initialRead.current();},[auto]);
  useEffect(()=>{if(live&&read){const timer=window.setInterval(()=>void execute(),10000);return ()=>window.clearInterval(timer);}},[live,read,execute]);
  const responseObject=asObject(data);
  const lastCursor=Array.isArray(data)&&data.length?asObject(data[data.length-1])?.cursor:null;
  const next=typeof lastCursor==='string'&&keys.includes('cursor')?{...query,cursor:lastCursor}:responseObject?.hasMore&&typeof responseObject.nextStartTime==='string'&&typeof responseObject.nextEndTime==='string'?{...query,startTime:responseObject.nextStartTime,endTime:responseObject.nextEndTime}:null;
  return <div className={'space-y-4 rounded-lg border bg-card p-4 '+(expanded?'fixed inset-4 z-50 overflow-auto shadow-2xl':'')}>
    <div className="flex flex-wrap justify-between items-center gap-2"><div><h3 className="font-semibold">{o.label}</h3><a href={o.docs} className="text-xs text-primary underline" target="_blank" rel="noreferrer">Render API reference</a></div><div className="flex gap-2"><Button size="icon" variant="ghost" aria-label={expanded?'Exit fullscreen':'Fullscreen'} onClick={()=>setExpanded(x=>!x)}>{expanded?<Minimize2 size={16}/>:<Maximize2 size={16}/>}</Button></div></div>
    {o.sensitive&&<p className="text-sm text-muted-foreground">This response may contain credentials or sensitive data. Values are fetched only when requested and are not stored in the Cloud Manager Redux cache.</p>}
    {o.child&&<Field label="Child ID / key / filename"><Input value={child} onChange={e=>setChild(e.target.value)} placeholder="Resource identifier from list response"/></Field>}
    {!!keys.length&&<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">{keys.map(k=><Field label={k} key={k}><Input placeholder={k.endsWith('Time')?'ISO 8601 timestamp':k} value={query[k]||''} onChange={e=>setQuery(prev=>({...prev,[k]:e.target.value}))}/></Field>)}</div>}
    {!!o.template&&<StructuredForm value={body} operation={o} onChange={setBody}/>}
    {!read&&(o.dangerous?<><p className="text-sm text-destructive">This operation may delete or overwrite data, interrupt a service, or modify access. Review the request carefully.</p><Field label={'Type '+r.name+' to confirm'}><Input value={confirm} onChange={e=>setConfirm(e.target.value)}/></Field></>:<label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)}/> Confirm this remote operation.</label>)}
    <div className="flex flex-wrap gap-2 items-center">{(!auto||o.group!=='Members'||!!error)&&<Button disabled={busy||o.child&&!child.trim()||!read&&(o.dangerous?confirm!==r.name:!ack)} onClick={()=>void execute()}>{busy?<Loader2 size={15} className="animate-spin"/>:read?<RefreshCw size={15}/>:<Play size={15}/>} {read?o.sensitive?'Reveal / fetch':'Refresh':'Execute'}</Button>}{auto&&o.group==='Members'&&busy&&<Loader2 size={16} className="animate-spin"/>}
      {read&&groupCanRefresh(o.group)&&<Button size="sm" variant={live?'secondary':'outline'} onClick={()=>setLive(x=>!x)}>{live?'Pause refresh':'Auto-refresh (10s)'}</Button>}
      {data!==undefined&&<Button size="sm" variant="outline" onClick={()=>{setData(undefined);setHidden(true);setLive(false);}}><EyeOff size={14}/> Hide result</Button>}
      {next&&<Button size="sm" variant="outline" disabled={busy} onClick={()=>{setQuery(next);void execute(next);}}>Next page</Button>}
    </div>
    {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}{data!==undefined&&!hidden&&<DataView value={data} group={o.group}/>}
  </div>;
}
function groupCanRefresh(group:string){return group==='Logs'||group==='Metrics';}
