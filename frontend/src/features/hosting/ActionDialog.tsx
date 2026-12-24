import {useState,type FormEvent} from 'react';
import {MoreHorizontal,Loader2,Play,Trash2,Pencil,Plus,RefreshCw,FileText,Terminal,ExternalLink} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Textarea} from '@/components/ui/textarea';
import {Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle} from '@/components/ui/dialog';
import {DropdownMenu,DropdownMenuContent,DropdownMenuItem,DropdownMenuTrigger} from '@/components/ui/dropdown-menu';
import {toast} from 'sonner';
import {useHostingOperationsQuery,request,message} from './api';
import {Failure,useRefresh,control} from './shared';
import type {Provider,Operation,ActionResult} from './types';

function icon(op:Operation){return op.destructive?Trash2:op.id.startsWith('create')?Plus:op.id==='edit'?Pencil:op.id==='logs'||op.id==='job-detail'?FileText:op.id.includes('deploy')||op.id==='release'?Play:RefreshCw;}
function object(v:unknown):v is Record<string,unknown>{return !!v&&typeof v==='object'&&!Array.isArray(v);}
function secureLinks(v:unknown):{key:string;url:string}[]{if(!v||typeof v!=='object')return [];return Object.entries(v).flatMap(([key,val])=>{if(typeof val==='string'&&key.toLowerCase().endsWith('url')){try{const u=new URL(val);if(u.protocol==='https:')return [{key,url:val}];}catch{/* not an URL */}}return secureLinks(val);});}
export function Actions({provider,id,target,name,disabled=false}:{provider:Provider;id:string;target:'scopes'|'resources';name:string;disabled?:boolean}){
 const q=useHostingOperationsQuery({provider,id,target});const refresh=useRefresh(provider);
 const [op,setOp]=useState<Operation|null>(null),[json,setJson]=useState('{}'),[confirm,setConfirm]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState<unknown>(null),[result,setResult]=useState<ActionResult|null>(null),[advanced,setAdvanced]=useState(false);
 const [zip,setZip]=useState<File|null>(null);
 const [source,setSource]=useState<'docker'|'git'>('docker'),[repo,setRepo]=useState(''),[branch,setBranch]=useState('main'),[image,setImage]=useState('nginx:alpine'),[service,setService]=useState(''),[region,setRegion]=useState('fra'),[instance,setInstance]=useState('free'),[port,setPort]=useState('80'),[min,setMin]=useState('1'),[max,setMax]=useState('1');
 function choose(o:Operation){setZip(null);setOp(o);setJson(JSON.stringify(o.template,null,2));setConfirm('');setError(null);setResult(null);setAdvanced(false);setSource('docker');setRepo('');setBranch('main');setService('');setImage('nginx:alpine');setRegion('fra');setInstance('free');setPort('80');setMin('1');setMax('1');}
 function close(){if(!busy){setZip(null);setOp(null);setJson('{}');setConfirm('');setResult(null);setError(null);}}
 const wizard=provider==='koyeb'&&op?.id==='create-service';
 const simple=op&&Object.values(op.template).every(v=>typeof v==='string'||typeof v==='number'||typeof v==='boolean');
 function parse(){const p:unknown=JSON.parse(json);if(!object(p))throw new Error('Enter a JSON object.');return p;}
 function body(){
  if(wizard&&!advanced){
   if(!service.trim()||!region.trim()||!instance.trim()||!Number.isInteger(Number(port))||Number(port)<1||Number(port)>65535||!Number.isInteger(Number(min))||!Number.isInteger(Number(max))||Number(min)<0||Number(max)<Number(min)||!(source==='docker'?image.trim():repo.trim()))throw new Error('Check service name, source, region, port and scaling.');
   return {definition:{name:service,type:'WEB',...(source==='docker'?{docker:{image}}:{git:{repository:repo,branch}}),regions:[region],instance_types:[{type:instance}],scalings:[{min:Number(min),max:Number(max)}],ports:[{port:Number(port),protocol:'http'}],routes:[{path:'/',port:Number(port)}]}};
  }return parse();
 }
 async function run(e:FormEvent){e.preventDefault();if(!op)return;setBusy(true);setError(null);setResult(null);
  try{const r=await request<ActionResult>(provider,'/'+target+'/'+id+'/actions','POST',{action:op.id,body:body(),confirm});setResult(r);setJson('{}');setConfirm('');refresh();toast.success(r.message);}
  catch(e){setError(e);toast.error(message(e));}finally{setBusy(false);}
 }
 async function uploadZip(){
  if(!zip||!result||!object(result.result))return;
  const {zipUploadUrl,jobId}=result.result;
  if(typeof zipUploadUrl!=='string'||typeof jobId!=='string'){setError(new Error('Upload URL or job ID missing.'));return;}
  if(!zip.name.toLowerCase().endsWith('.zip')||zip.size>5_000_000_000){setError(new Error('Choose a ZIP archive no larger than 5 GB.'));return;}
  setBusy(true);setError(null);
  try{
   const url=new URL(zipUploadUrl);
   if(url.protocol!=='https:'||!/\.amazonaws\.com(?:\.cn)?$/i.test(url.hostname))throw new Error('Unexpected AWS upload host.');
   // The browser sends the file directly to AWS. Never proxy it or attach Cloud Manager credentials.
   const upload=await fetch(url,{method:'PUT',body:zip,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
   if(!upload.ok)throw new Error('AWS upload failed (HTTP '+upload.status+'). Prepare a fresh upload URL or use the AWS CLI.');
   const started=await request<ActionResult>(provider,'/'+target+'/'+id+'/actions','POST',{action:'start-upload',body:{jobId}});
   setResult(started);setZip(null);refresh();toast.success(started.message);
  }catch(e){setError(new Error(message(e)+' If browser upload is blocked by CORS, PUT the ZIP with curl to the prepared URL, then use Start uploaded deployment with the same job ID. If upload succeeded but start failed, sync before retrying.'));}
  finally{setBusy(false);}
 }
 const opts=q.data??[];
 const primary=opts.find(o=>o.id==="create-app"||o.id==="create-branch"||o.id==="create-service");
 return <>{primary&&<Button size="sm" disabled={disabled} onClick={()=>choose(primary)}><Plus className="size-4"/>{primary.label}</Button>}<DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="sm" disabled={disabled||q.isLoading}><MoreHorizontal className="size-4"/>Actions</Button></DropdownMenuTrigger><DropdownMenuContent align="end" className="w-64 max-h-[60vh] overflow-auto">{q.isError?<DropdownMenuItem onClick={()=>void q.refetch()}>Retry loading actions</DropdownMenuItem>:opts.length===0?<DropdownMenuItem disabled>No actions available</DropdownMenuItem>:opts.filter(o=>o.id!==primary?.id).map(o=>{const Icon=icon(o);return <DropdownMenuItem className={'whitespace-nowrap '+(o.destructive?'text-destructive':'')} key={o.id} onSelect={()=>choose(o)}><Icon className="size-4 shrink-0"/>{o.label}</DropdownMenuItem>;})}</DropdownMenuContent></DropdownMenu>
 <Dialog open={!!op} onOpenChange={v=>{if(!v)close();}}><DialogContent className="sm:max-w-2xl max-h-[88dvh] overflow-y-auto"><DialogHeader><DialogTitle>{op?.label}</DialogTitle><DialogDescription>{op?.hint}</DialogDescription></DialogHeader>
 {error!==null&&<Failure error={error}/>}
 {result?<div className="space-y-3"><p className="text-sm">{result.message}</p>{op?.id==='prepare-upload'&&object(result.result)&&typeof result.result.zipUploadUrl==='string'&&<div className="rounded-md border p-3 space-y-2"><Label htmlFor="hosting-zip">Select built website ZIP (up to 5 GB)</Label><Input id="hosting-zip" type="file" accept=".zip,application/zip" disabled={busy} onChange={e=>setZip(e.target.files?.[0]??null)}/><Button disabled={!zip||busy} onClick={()=>void uploadZip()}>{busy&&<Loader2 className="size-4 animate-spin"/>}Upload and deploy</Button><p className="text-xs text-muted-foreground">Uploads directly to AWS. If blocked by CORS, use the returned URL with curl and then start the job.</p></div>}{secureLinks(result.result).map(({key,url},i)=><a key={i} href={url} target="_blank" rel="noreferrer" className="flex gap-2 items-center text-sm text-primary underline"><ExternalLink className="size-4"/>{key}</a>)}<pre className="max-h-[48vh] overflow-auto rounded-md bg-[#1e1e1e] p-3 text-xs text-[#d4d4d4] whitespace-pre-wrap break-all">{object(result.result)&&typeof result.result.text==='string'?result.result.text:JSON.stringify(result.result,null,2)}</pre><DialogFooter><Button disabled={busy} onClick={close}>Close</Button></DialogFooter></div>:
 <form onSubmit={run} className="space-y-3">
 {wizard&&!advanced&&<div className="grid gap-3 sm:grid-cols-2">
 <label className="space-y-1 text-sm">Service name<Input value={service} onChange={e=>setService(e.target.value)} required/></label>
 <label className="space-y-1 text-sm">Source<select className={control+' w-full'} value={source} onChange={e=>setSource(e.target.value as 'docker'|'git')}><option value="docker">Docker image</option><option value="git">Git repository</option></select></label>
 {source==='docker'?<label className="sm:col-span-2 space-y-1 text-sm">Image<Input required value={image} onChange={e=>setImage(e.target.value)}/></label>:<><label className="space-y-1 text-sm">Repository<Input required value={repo} onChange={e=>setRepo(e.target.value)}/></label><label className="space-y-1 text-sm">Branch<Input value={branch} onChange={e=>setBranch(e.target.value)}/></label></>}
 {[['Region',region,setRegion],['Instance type',instance,setInstance],['HTTP port',port,setPort],['Minimum instances',min,setMin],['Maximum instances',max,setMax]].map(([label,value,set])=><label key={String(label)} className="space-y-1 text-sm">{String(label)}<Input value={String(value)} onChange={e=>(set as (v:string)=>void)(e.target.value)} required/></label>)}
 </div>}
 {!wizard&&!advanced&&simple&&op&&Object.entries(op.template).map(([key,value])=><label className="space-y-1 text-sm block" key={key}>{key}{typeof value==='boolean'?<select className={control+' w-full'} value={String(parse()[key]??value)} onChange={e=>setJson(JSON.stringify({...parse(),[key]:e.target.value==='true'},null,2))}><option>true</option><option>false</option></select>:<Input type={typeof value==='number'?'number':/token|password|value/i.test(key)?'password':'text'} autoComplete="off" value={String(parse()[key]??'')} onChange={e=>setJson(JSON.stringify({...parse(),[key]:typeof value==='number'?Number(e.target.value):e.target.value},null,2))}/>}</label>)}
 {(advanced||(!wizard&&!simple))&&<div className="space-y-1"><Label htmlFor="hosting-action-json">Provider request JSON</Label><Textarea id="hosting-action-json" spellCheck={false} autoComplete="off" className="min-h-64 font-mono text-xs" value={json} onChange={e=>setJson(e.target.value)}/></div>}
 {(wizard||simple)&&<Button type="button" size="sm" variant="ghost" onClick={()=>{if(!advanced){try{setJson(JSON.stringify(body(),null,2));}catch{setJson(JSON.stringify(op?.template??{},null,2));}}else{setJson(JSON.stringify(op?.template??{},null,2));}setAdvanced(!advanced);}}>{advanced?'Reset to simple form':'Advanced JSON'}</Button>}
 {op?.destructive&&<div className="space-y-1"><Label htmlFor="hosting-action-confirm">Type {name} to confirm remote operation</Label><Input id="hosting-action-confirm" value={confirm} onChange={e=>setConfirm(e.target.value)} required/></div>}
 <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={close}>Cancel</Button><Button type="submit" variant={op?.destructive?'destructive':'default'} disabled={busy||(op?.destructive&&confirm!==name)}>{busy&&<Loader2 className="size-4 animate-spin"/>}{op?.label}</Button></DialogFooter></form>}
 </DialogContent></Dialog></>;
}
export function CliAccess({remoteId}:{remoteId:string}){const id=/^[a-zA-Z0-9_-]+$/.test(remoteId)?remoteId:"'"+remoteId.replaceAll("'","'\\''")+"'";return <div className="rounded-lg border p-4 space-y-2"><h3 className="flex items-center gap-2 text-sm font-medium"><Terminal className="size-4"/>Instance shell (CLI)</h3><p className="text-sm text-muted-foreground">Use an authenticated Koyeb CLI. Browser shell and filesystem access are not available in this integration.</p><pre className="overflow-auto rounded-md bg-muted p-3 text-xs">koyeb instances exec {id} -- /bin/sh</pre></div>;}
