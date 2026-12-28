import {useState,type FormEvent} from 'react';
import {Link} from 'react-router-dom';
import {MoreHorizontal,Loader2,Play,Trash2,Pencil,Plus,RefreshCw,FileText,Terminal,Upload} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Textarea} from '@/components/ui/textarea';
import {Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle} from '@/components/ui/dialog';
import {DropdownMenu,DropdownMenuContent,DropdownMenuItem,DropdownMenuTrigger} from '@/components/ui/dropdown-menu';
import Editor from '@/components/common/LocalMonacoEditor';
import {toast} from 'sonner';
import {useAzureOperationsQuery,request,message} from './api';
import {Failure,JsonPanel,Status,useRefresh,control} from './shared';
import {type Node,type Operation,type Result,isObject} from './types';
import {templates} from './templates';
function icon(op:Operation){return op.id==='delete'?Trash2:op.id.startsWith('create')?Plus:op.id==='edit'?Pencil:op.id.includes('command')?Terminal:op.readOnly?FileText:op.id.includes('deploy')||op.id==='start'?Play:RefreshCw;}
function parse(value:string){const p:unknown=JSON.parse(value);if(!isObject(p))throw new Error('Expected a JSON object.');return p;}
export function Actions({node}:{node:Node}){
 const q=useAzureOperationsQuery(node.id);const refresh=useRefresh();const [op,setOp]=useState<Operation|null>(null),[json,setJson]=useState('{}'),[confirm,setConfirm]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState<unknown>(null),[result,setResult]=useState<Result|null>(null),[raw,setRaw]=useState(false),[dark,setDark]=useState(true);
 const options=q.data??[];const primary=options.find(o=>o.id==='create-group'||o.id==='create-container'||o.id==='deploy-template');
 function choose(o:Operation){setOp(o);setJson(JSON.stringify(o.template,null,2));setConfirm('');setError(null);setResult(null);setRaw(false);}
 function close(){if(!busy){setOp(null);setJson('{}');setConfirm('');setResult(null);setError(null);}}
 const deployment=op&&['deploy-template','validate-template','what-if'].includes(op.id);
 const simple=op&&Object.values(op.template).every(v=>['string','number','boolean'].includes(typeof v))&&!raw;
 function fields(){try{return parse(json);}catch{return op?.template??{};}}
 function changeField(key:string,value:unknown){setJson(JSON.stringify({...fields(),[key]:value},null,2));}
 function preset(value:string){if(value in templates){const t=templates[value as keyof typeof templates];setJson(JSON.stringify({deploymentName:'cloud-manager-'+Date.now(),template:t.template,parameters:t.parameters},null,2));}}
 async function loadTemplate(file:File|null){
  if(!file)return;setError(null);
  try{if(file.size>2*1024*1024)throw new Error('Template must be under 2 MiB.');const t=parse(await file.text());const params:Record<string,unknown>={};
   if(isObject(t.parameters))for(const [name,definition] of Object.entries(t.parameters)){if(isObject(definition)&&'defaultValue' in definition)continue;params[name]={value:''};}
   setJson(JSON.stringify({deploymentName:'cloud-manager-'+Date.now(),template:t,parameters:params},null,2));toast.success('Template loaded');
  }catch(e){setError(e);}
 }
 async function run(e:FormEvent){e.preventDefault();if(!op)return;setBusy(true);setError(null);
  try{const response=await request<Result>('/nodes/'+node.id+'/actions','POST',{action:op.id,body:parse(json),confirm});setResult(response);setJson('{}');setConfirm('');refresh();toast.success(response.message);}
  catch(e){setError(e);toast.error(message(e));refresh(false);}finally{setBusy(false);}
 }
 return <>{primary&&<Button size="sm" onClick={()=>choose(primary)}><Plus className="size-4"/>{primary.label}</Button>}<DropdownMenu><DropdownMenuTrigger asChild><Button size="sm" variant="outline" disabled={q.isLoading}><MoreHorizontal className="size-4"/>Actions</Button></DropdownMenuTrigger><DropdownMenuContent align="end" className="w-64 max-h-[65dvh] overflow-auto">{q.isError?<DropdownMenuItem onClick={()=>void q.refetch()}>Retry loading actions</DropdownMenuItem>:options.filter(o=>o.id!==primary?.id).map(o=>{const Icon=icon(o);return <DropdownMenuItem onSelect={()=>choose(o)} key={o.id} className={'whitespace-nowrap '+(o.id==='delete'?'text-destructive':'')}><Icon className="size-4 shrink-0"/>{o.label}</DropdownMenuItem>;})}</DropdownMenuContent></DropdownMenu>
 <Dialog open={!!op} onOpenChange={v=>{if(!v)close();}}><DialogContent className="sm:max-w-4xl max-h-[91dvh] overflow-y-auto" showCloseButton={!busy}><DialogHeader><DialogTitle>{op?.label}</DialogTitle><DialogDescription>{op?.hint}</DialogDescription></DialogHeader>
 {error!==null&&<Failure error={error}/>}
 {result?<div className="space-y-2"><div className="flex gap-2 items-center"><Status value={result.status}/><span className="text-sm">{result.message}</span></div>{result.taskId&&<Button variant="outline" size="sm" asChild><Link to={'/azure/activity?task='+result.taskId}>Open operation activity</Link></Button>}<JsonPanel value={result.result}/><DialogFooter><Button onClick={close}>Close</Button></DialogFooter></div>:
 <form onSubmit={run} className="space-y-3">
 {deployment&&<><div className="flex flex-wrap items-center gap-2"><label className="text-xs">Operation <select className={control} value={op?.id??''} onChange={e=>{const next=options.find(x=>x.id===e.target.value);if(next){setOp(next);setConfirm('');}}}><option value="validate-template">Validate</option><option value="what-if">What-if preview</option><option value="deploy-template">Deploy incremental</option></select></label><select aria-label="Template example" className={control+' max-w-64'} defaultValue="" onChange={e=>preset(e.target.value)}><option value="">Template example</option>{Object.entries(templates).map(([key,t])=><option value={key} key={key}>{t.label}</option>)}</select><label className="inline-flex items-center gap-1 text-xs cursor-pointer"><Upload className="size-4"/>Import template<Input type="file" accept=".json,application/json" className="max-w-52 h-8" onChange={e=>void loadTemplate(e.target.files?.[0]??null)}/></label></div><p className="text-xs text-muted-foreground">The request always uses Incremental mode. Review What-if, resource names, region, SKU and billing before deploying. Import plain ARM JSON; enter parameter values in the request.</p></>}
 {simple&&op&&Object.entries(op.template).map(([key,original])=><label key={key} className="block space-y-1 text-sm">{key}<Input value={String(fields()[key]??'')} type={typeof original==='number'?'number':'text'} onChange={e=>changeField(key,typeof original==='number'?Number(e.target.value):e.target.value)}/></label>)}
 {(!simple||raw)&&<div className="rounded-md border overflow-hidden"><div className="flex gap-2 items-center justify-between border-b p-1"><Label className="pl-2">Request JSON</Label><div className="flex items-center gap-1"><Button type="button" size="sm" variant="ghost" onClick={()=>setDark(v=>!v)}>{dark?'Light':'Dark'}</Button><Button type="button" size="sm" variant="ghost" onClick={()=>{try{setJson(JSON.stringify(parse(json),null,2));}catch(e){setError(e);}}}>Format</Button></div></div>{raw?<Textarea className="min-h-[40dvh] font-mono text-xs" spellCheck={false} value={json} onChange={e=>setJson(e.target.value)}/>:<Editor height="40dvh" defaultLanguage="json" theme={dark?'vs-dark':'light'} value={json} onChange={v=>setJson(v??'')} options={{automaticLayout:true,minimap:{enabled:false},scrollBeyondLastLine:false,wordWrap:'on',fontSize:12}}/>}</div>}
 {op&&Object.keys(op.template).length>0&&<Button type="button" variant="ghost" size="sm" onClick={()=>setRaw(v=>!v)}>{raw?'Use structured editor':'Plain JSON input'}</Button>}
 {op?.confirmation&&<div className="space-y-1"><Label htmlFor="az-action-confirm">Type {node.name} to confirm</Label><Input id="az-action-confirm" required value={confirm} onChange={e=>setConfirm(e.target.value)}/></div>}
 <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={close}>Cancel</Button><Button type="submit" disabled={busy||(op?.confirmation&&confirm!==node.name)} variant={op?.id==='delete'?'destructive':'default'}>{busy&&<Loader2 className="size-4 animate-spin"/>}{op?.label}</Button></DialogFooter></form>}
 </DialogContent></Dialog></>;
}
