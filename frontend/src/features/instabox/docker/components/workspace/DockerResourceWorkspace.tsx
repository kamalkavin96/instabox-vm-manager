import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Activity, Box, FileText, FolderOpen, GitBranch, HardDrive, Info, Layers, List, Network, Plug, RefreshCw, Terminal, Maximize2, Minimize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MachineParentLink } from '../../../components/ParentReference';

import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import type { DockerFleet, DockerManagementTarget } from '../../types/docker.types';
import { getDockerDetails } from '../../services/dockerWorkspaceApi';
import { readDockerManagement } from '../../services/dockerReadApi';
import { getDockerError } from '../../utils/docker.utils';
import DockerFileExplorer from './DockerFileExplorer';
import DockerLiveDashboard from './DockerLiveDashboard';

type RecordValue = Record<string, unknown>;
const record = (v: unknown):RecordValue => v!==null&&typeof v==='object'&&!Array.isArray(v)?v as RecordValue:{};
const list = (v:unknown):unknown[] => Array.isArray(v)?v:[];
const text = (v:unknown):string => v===null||v===undefined||v===''?'—':typeof v==='string'?v:typeof v==='object'?JSON.stringify(v,null,2):String(v);
const bytes=(v:unknown)=>typeof v==='number'?(v<1048576?(v/1024).toFixed(1)+' KiB':(v/1048576).toFixed(1)+' MiB'):text(v);
const time=(v:unknown)=>typeof v==='number'?new Date(v*1000).toLocaleString():text(v);
const name=(r:RecordValue)=>list(r.Names).map(n=>String(n).replace(/^\//,'')).join(', ')||text(r.Id);
const label=(s:string)=>s.replace(/([a-z0-9])([A-Z])/g,'$1 $2');

function KeyValues({value,title}:{value:unknown;title:string}){
  const data=Object.entries(record(value));
  return <section className="min-w-0 rounded-md border bg-card"><h3 className="border-b bg-muted/30 px-3 py-2 text-xs font-semibold">{title}</h3>
    <dl className="divide-y">{data.map(([k,v])=><div key={k} className="grid grid-cols-[minmax(100px,0.8fr)_minmax(0,2fr)] gap-3 px-3 py-2 text-xs"><dt className="text-muted-foreground">{label(k)}</dt><dd className="min-w-0 whitespace-pre-wrap break-all font-mono">{text(v)}</dd></div>)}{!data.length&&<div className="p-3 text-xs text-muted-foreground">No information reported.</div>}</dl>
  </section>;
}
function DataTable({head,rows,empty='No entries.'}:{head:string[];rows:ReactNode[][];empty?:string}){
  return <div className="min-h-0 min-w-0 overflow-auto rounded-md border"><table className="w-full text-xs">
    <thead className="sticky top-0 z-10 bg-muted text-left"><tr>{head.map((v,i)=><th key={i} className="whitespace-nowrap px-3 py-2 font-medium">{v}</th>)}</tr></thead>
    <tbody>{rows.map((row,i)=><tr key={i} className="border-t hover:bg-muted/30">{row.map((v,j)=><td key={j} className="max-w-96 break-words px-3 py-2">{v}</td>)}</tr>)}{rows.length===0&&<tr><td colSpan={head.length} className="p-6 text-center text-muted-foreground">{empty}</td></tr>}</tbody>
  </table></div>;
}
function Processes({target}:{target:DockerManagementTarget}){
  const [data,setData]=useState<RecordValue>({});const [error,setError]=useState('');const [loading,setLoading]=useState(true);const [version,setVersion]=useState(0);
  useEffect(()=>{const c=new AbortController();setLoading(true);setError('');
    readDockerManagement({machineId:target.machineId!,kind:'containers',action:'top',body:{resourceId:target.resourceId}},c.signal)
      .then(r=>{if(!c.signal.aborted)setData(record(r.data));}).catch(e=>{if(!c.signal.aborted)setError(getDockerError(e));}).finally(()=>{if(!c.signal.aborted)setLoading(false);});
    return()=>c.abort();},[target.machineId,target.resourceId,version]);
  return <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden"><div className="flex shrink-0 justify-end"><Button variant="outline" size="sm" disabled={loading} onClick={()=>setVersion(v=>v+1)}><RefreshCw className="size-3.5" />Refresh</Button></div>
    {error&&<p className="text-xs text-destructive">{error}</p>}{loading&&<p className="text-xs text-muted-foreground">Loading processes…</p>}
    <DataTable head={list(data.Titles).map(String)} rows={list(data.Processes).map(r=>list(r).map(text))} empty="No processes reported." />
  </div>;
}

export default function DockerResourceWorkspace({target,fleet,onClose,onAction}:{target:DockerManagementTarget;fleet:DockerFleet;onClose:()=>void;onAction:(target:DockerManagementTarget)=>void}){
  const {kind,machineId,resourceId}=target;
  const startTab=target.action==='files'?'files':target.action==='stats'?'statistics':'overview';
  const [active,setActive]=useState(startTab);
  const [data,setData]=useState<RecordValue>({});
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [version,setVersion]=useState(0);
  const [maximized,setMaximized]=useState(false);
  const dirty=useRef(false);
  const onDirtyChange=useCallback((value:boolean)=>{dirty.current=value;},[]);
  const canLeave=()=>!dirty.current||window.confirm('Discard unsaved file changes?');
  const dispatch=(next:DockerManagementTarget)=>{if(canLeave())onAction(next);};
  const valid=Boolean(machineId&&resourceId&&kind!=='engine');
  useEffect(()=>{
    if(!machineId||!resourceId||kind==='engine'){setLoading(false);return;}
    const controller=new AbortController();setLoading(true);setError('');
    getDockerDetails(machineId,kind,resourceId,controller.signal)
      .then(value=>{if(!controller.signal.aborted)setData(value);})
      .catch(e=>{if(!controller.signal.aborted)setError(getDockerError(e,'Unable to load Docker details.'));})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[machineId,resourceId,kind,version]);

  const tabs = kind==='containers'?
    [{id:'overview',label:'Overview',icon:Info},{id:'statistics',label:'Live stats',icon:Activity},{id:'files',label:'Files',icon:FolderOpen},{id:'ports',label:'Ports',icon:Plug},{id:'networks',label:'Networks',icon:Network},{id:'mounts',label:'Mounts',icon:HardDrive},{id:'processes',label:'Processes',icon:List}]
    :kind==='images'?[{id:'overview',label:'Overview',icon:Info},{id:'history',label:'Layers & history',icon:Layers},{id:'containers',label:'Containers',icon:Box},{id:'files',label:'Files',icon:FolderOpen}]
    :kind==='networks'?[{id:'overview',label:'Overview',icon:Info},{id:'containers',label:'Endpoints',icon:Network},{id:'ports',label:'Ports',icon:Plug}]
    :[{id:'overview',label:'Overview',icon:Info},{id:'files',label:'Files',icon:FolderOpen},{id:'containers',label:'Attachments',icon:GitBranch}];
  const related=list(data.containers).map(record);
  const containerRows = fleet.containers.filter(c=>c.machineId===machineId);
  const openRelated=(row:RecordValue,action:'workspace'|'files')=>dispatch({kind:'containers',action,machineId,machineName:target.machineName,resourceId:String(row.Id),label:name(row),...(action==='files'&&typeof row.mountPath==='string'?{initialPath:row.mountPath}:{})});
  const portRows:ReactNode[][] = kind==='containers'?
    Object.entries(record(data.ports)).flatMap(([privatePort, bindings])=>{
      const values=list(bindings).map(record);
      return values.length?values.map(v=>[privatePort,text(v.HostIp),text(v.HostPort),<Badge variant="outline">Published</Badge>]):[[privatePort,'—','—',<Badge variant="outline">Exposed only</Badge>]];
    }):related.flatMap(r=>list(r.Ports).map(record).map(v=>[name(r),text(v.PrivatePort)+'/'+text(v.Type),text(v.IP),text(v.PublicPort),<Badge variant="outline">{v.PublicPort!==undefined&&v.PublicPort!==null?'Published':'Exposed only'}</Badge>]));
  const overviewState=record(record(data.overview).State);
  const running=overviewState.Running===true&&overviewState.Paused!==true;
  const panes=(id:string,children:ReactNode)=>active===id&&<TabsContent value={id} className="mt-0 flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">{children}</TabsContent>;
  return <Dialog open onOpenChange={open=>{if(!open&&canLeave())onClose();}}>
    <DialogContent className={'flex min-h-0 flex-col gap-2 overflow-hidden p-3 '+(maximized?'h-[94dvh] w-[96vw] max-w-[96vw] sm:max-w-[96vw]':'h-[90dvh] w-[calc(100%-2rem)] max-w-[88rem] sm:max-w-[88rem]')} onInteractOutside={e=>e.preventDefault()}>
      <div className="flex shrink-0 flex-wrap items-center gap-2 pr-6"><DialogHeader className="min-w-0 flex-1"><DialogTitle className="flex min-w-0 items-center gap-2"><Box className="size-5 shrink-0 text-primary" /><span className="truncate">{target.label||resourceId}</span><Badge variant="outline">{kind==='containers'?'Container':kind==='images'?'Image':kind==='networks'?'Network':'Volume'}</Badge></DialogTitle>
        <DialogDescription className="truncate" title={resourceId}>{resourceId}</DialogDescription>
        <MachineParentLink name={target.machineName} id={machineId} beforeNavigate={() => { if (!canLeave()) return false; onClose(); return true; }} />
        </DialogHeader>
      <div className="flex shrink-0 flex-wrap items-center gap-1">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">{onlyStatus(kind,overviewState,loading,error)}</div>
        <div className="flex flex-wrap items-center gap-1">
          {kind==='containers'&&<><Button size="sm" className="h-7 px-2 text-xs" variant="outline" onClick={()=>dispatch({...target,action:'logs'})}><FileText className="size-3.5" />Logs</Button><Button size="sm" className="h-7 px-2 text-xs" variant="outline" disabled={!running} onClick={()=>dispatch({...target,action:'terminal'})}><Terminal className="size-3.5" />Terminal</Button></>}
          <Button size="sm" className="h-7 px-2 text-xs" variant="outline" disabled={loading} onClick={()=>setVersion(v=>v+1)}><RefreshCw className={'size-3.5 '+(loading?'animate-spin':'')} />Refresh</Button>
          <Button size="icon" variant="ghost" aria-label={maximized?'Restore':'Maximize'} onClick={()=>setMaximized(v=>!v)}>{maximized?<Minimize2 className="size-4" />:<Maximize2 className="size-4" />}</Button>
        </div>
      </div></div>
      {error&&<p role="alert" className="shrink-0 rounded-md border border-destructive/30 bg-destructive/5 p-2 text-xs text-destructive">{error}</p>}
      {!valid?<p className="text-sm text-destructive">Sync inventory and select a resource with its full ID.</p>:<Tabs value={active} onValueChange={value=>{if(value!==active&&canLeave())setActive(value);}} className="flex min-h-0 flex-1 flex-col gap-2">
        <TabsList className="flex h-8 w-full shrink-0 gap-1 overflow-x-auto">{tabs.map(t=><TabsTrigger key={t.id} value={t.id} className="min-w-max flex-1 whitespace-nowrap px-2 py-1"><t.icon className="size-3.5" />{t.label}</TabsTrigger>)}</TabsList>
        {panes('overview',<div className="min-h-0 flex-1 overflow-auto"><div className="grid gap-3 lg:grid-cols-2"><KeyValues title="Overview" value={data.overview} />{kind==='containers'&&<><KeyValues title="State" value={overviewState} /><KeyValues title="Configuration" value={data.configuration}/><KeyValues title="Runtime limits" value={data.runtime}/></>}{kind==='images'&&<KeyValues title="Image configuration" value={data.configuration} />}</div></div>)}
        {panes('statistics',<DockerLiveDashboard containers={containerRows} fixedMachineId={machineId} containerId={resourceId} beforeNavigate={() => { if (!canLeave()) return false; onClose(); return true; }} />)}
        {panes('files',kind==='images'?<div className="min-h-0 overflow-auto space-y-3"><p className="text-xs text-muted-foreground">The image is immutable. Browse a running container created from this image; its writable layer and mounts may differ from the original image.</p>
          <DataTable head={['Container','State','Files']} rows={related.map(r=>[name(r),text(r.State),<Button size="sm" disabled={r.State!=='running'} variant="outline" onClick={()=>openRelated(r,'files')}><FolderOpen className="size-3.5" />Browse files</Button>])} empty="No containers use this image. Create a container explicitly to browse its files." /></div>
          :kind==='volumes'&&data.filesSupported===false?<p className="text-sm text-muted-foreground">This volume uses driver options or a non-local driver. Browse files through an attached running container instead.</p>
          :<DockerFileExplorer target={{machineId:machineId!,kind:kind==='volumes'?'volumes':'containers',id:resourceId!}} initialPath={target.initialPath} onDirtyChange={onDirtyChange} fullscreen={maximized} onToggleFullscreen={()=>setMaximized(v=>!v)} />)}
        {panes('ports',<><p className="shrink-0 text-xs text-muted-foreground">{kind==='networks'?'Ports belong to attached containers; published bindings are on the VM host.':'Container exposed ports and published host bindings.'}</p><DataTable head={kind==='networks'?['Container','Container port','Host IP','Host port','Type']:['Container port','Host IP','Host port','Type']} rows={portRows}/></>)}
        {panes('networks',<DataTable head={['Network','IPv4','Gateway','IPv6','MAC','Endpoint']} rows={Object.entries(record(data.interfaces)).map(([n,v])=>{const r=record(v);return[n,text(r.IPAddress),text(r.Gateway),text(r.GlobalIPv6Address),text(r.MacAddress),text(r.EndpointID)];})}/>)}
        {panes('mounts',<DataTable head={['Type','Name / source','Destination','Mode','Propagation','Files']} rows={list(data.mounts).map(record).map(r=>[text(r.Type),text(r.Name||r.Source),text(r.Destination),r.RW===true?'Read/write':'Read only',text(r.Propagation),<Button size="sm" variant="outline" disabled={!running||typeof r.Destination!=='string'} onClick={()=>dispatch({...target,action:'files',initialPath:String(r.Destination)})}><FolderOpen className="size-3.5" />Open</Button>])}/>)}
        {panes('processes',<Processes target={target}/>)}
        {panes('history',<div className="min-h-0 flex-1 space-y-3 overflow-auto"><h3 className="text-xs font-semibold">Image layers</h3><DataTable head={['Layer','Digest']} rows={list(data.layers).map((v,i)=>[i+1,<span className="font-mono break-all">{text(v)}</span>])}/><h3 className="text-xs font-semibold">Build history</h3><DataTable head={['Image ID','Created','Size','Tags']} rows={list(data.history).map(record).map(r=>[text(r.Id),time(r.Created),bytes(r.Size),text(r.Tags)])}/></div>)}
        {panes('containers',<DataTable head={kind==='networks'?['Container','State','IPv4','IPv6','MAC','Open']:kind==='volumes'?['Container','State','Mount path','Mode','Open']:['Container','State','Image','Open']}
          rows={related.map(r=>{
            const actions=<div className="flex gap-1 whitespace-nowrap"><Button size="sm" variant="outline" onClick={()=>openRelated(r,'workspace')}>Details</Button><Button size="sm" variant="ghost" disabled={r.State!=='running'} onClick={()=>openRelated(r,'files')}><FolderOpen className="size-3.5" />Files</Button></div>;
            const endpoint=record(r.endpoint);
            return kind==='networks'?[name(r),text(r.State),text(endpoint.IPv4Address||endpoint.IPAddress),text(endpoint.IPv6Address||endpoint.GlobalIPv6Address),text(endpoint.MacAddress),actions]:kind==='volumes'?[name(r),text(r.State),text(r.mountPath),r.readWrite===true?'Read/write':'Read only',actions]:[name(r),text(r.State),text(r.Image),actions];
          })}/>)}
      </Tabs>}
    </DialogContent>
  </Dialog>;
}

function onlyStatus(kind:string,state:RecordValue,loading:boolean,error:string){
  if(loading)return <Badge variant="outline">Loading details</Badge>;
  if(error)return <Badge variant="outline">Refresh unavailable</Badge>;
  return kind==='containers'?<Badge variant="outline" className={state.Running===true?'text-emerald-500':''}>{text(state.Status)}</Badge>:<Badge variant="outline">Details loaded</Badge>;
}
