import {useState,type FormEvent,type ReactNode} from 'react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle} from '@/components/ui/dialog';
import {KeyRound,Loader2,Plus} from 'lucide-react';
import {toast} from 'sonner';
import {request,errorText,useGetVercelAccountsQuery,useGetVercelResourcesQuery} from '../api/vercelApi';
import {parentKind,singular,type Account,type Kind,type Resource,type Result} from '../api/types';
import {useRefresh} from './shared';

const inputClass='w-full rounded-md border bg-background px-3 py-2 text-sm';
export function Field({label,children}:{label:string;children:ReactNode}){return <label className="block space-y-1.5 text-sm"><span className="font-medium">{label}</span>{children}</label>;}
function Modal({title,description,busy,close,children,submit,error,button='Save',danger=false,disabled=false}:{title:string;description:string;busy:boolean;close:()=>void;children:ReactNode;submit:()=>Promise<void>;error:string;button?:string;danger?:boolean;disabled?:boolean}){
  const handle=(e:FormEvent)=>{e.preventDefault();void submit();};
  return <Dialog open onOpenChange={v=>{if(!v&&!busy)close();}}><DialogContent className="max-h-[90dvh] overflow-auto sm:max-w-lg"><DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader><form onSubmit={handle} className="space-y-4">{children}{error&&<p role="alert" className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">{error}</p>}<DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={close}>Cancel</Button><Button type="submit" disabled={busy||disabled} variant={danger?'destructive':'default'}>{busy&&<Loader2 className="size-4 animate-spin"/>}{button}</Button></DialogFooter></form></DialogContent></Dialog>;
}
export function CredentialButton({account}:{account?:Account}){
  const [open,setOpen]=useState(false);
  return <><Button size="sm" variant={account?'outline':'default'} onClick={()=>setOpen(true)}>{account?<KeyRound className="size-4"/>:<Plus className="size-4"/>}{account?'Replace token':'Add account'}</Button>{open&&<CredentialDialog account={account} close={()=>setOpen(false)}/>}</>;
}
function CredentialDialog({account,close}:{account?:Account;close:()=>void}){
  const [token,setToken]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const refresh=useRefresh();
  const submit=async()=>{setBusy(true);setError('');try{
    const a=await request<Account>(account?'/accounts/'+account.id+'/credential':'/accounts',account?'PUT':'POST',{token:token.trim()});
    setToken('');refresh();toast.success(account?'Token replaced':'Account connected');
    try{await request('/accounts/'+a.id+'/sync','POST');refresh();}catch{toast.info('Account saved. Use Sync to import resources.');}
    close();
  }catch(e){setError(errorText(e));}finally{setBusy(false);}};
  return <Modal title={account?'Replace Vercel access token':'Connect Vercel account'} description="Use an access token covering the teams you want to manage. Your account name is detected automatically." busy={busy} close={close} submit={submit} error={error} button={account?'Replace':'Connect'} disabled={!token.trim()}><Field label="Access token"><Input autoComplete="off" type="password" required value={token} onChange={e=>setToken(e.target.value)}/></Field><a className="text-sm text-primary underline" href="https://vercel.com/account/tokens" target="_blank" rel="noreferrer">Create an access token in Vercel ↗</a></Modal>;
}

function ParentPicker({kind,accountId,value,onChange}:{kind:Kind;accountId?:string;value:string;onChange:(id:string)=>void}){
  const parent=parentKind[kind];
  const [search,setSearch]=useState(''),[page,setPage]=useState(0);
  const accounts=useGetVercelAccountsQuery(undefined,{skip:!!parent});
  const resources=useGetVercelResourcesQuery({kind:parent,accountId,search,page,size:25},{skip:!parent});
  if(!parent)return <Field label="Account"><select className={inputClass} required value={value} onChange={e=>onChange(e.target.value)}><option value="">Select account</option>{(accounts.data||[]).filter(a=>!accountId||a.id===accountId).map(a=><option key={a.id} value={a.id}>{a.name} ({a.email||a.username})</option>)}</select>{accounts.error&&<span className="text-xs text-destructive">{errorText(accounts.error)}</span>}</Field>;
  return <div className="space-y-2"><Field label={'Search '+singular[parent].toLowerCase()}><Input placeholder="Search by name or ID" value={search} onChange={e=>{setSearch(e.target.value);setPage(0);onChange('');}}/></Field><Field label={singular[parent]}><select className={inputClass} required value={value} onChange={e=>onChange(e.target.value)}><option value="">{resources.isFetching?'Loading…':'Select '+singular[parent].toLowerCase()}</option>{(resources.currentData?.content||[]).filter(r=>r.syncStatus!=='MISSING').map(r=><option key={r.id} value={r.id}>{r.accountName} / {r.parentName} / {r.name}</option>)}</select></Field>{resources.error&&<p className="text-xs text-destructive">{errorText(resources.error)}</p>}<div className="flex items-center justify-between text-xs text-muted-foreground"><Button type="button" size="sm" variant="outline" disabled={!page} onClick={()=>{setPage(p=>p-1);onChange('');}}>Previous</Button>{page+1} / {Math.max(1,Math.ceil((resources.currentData?.total||0)/25))}<Button type="button" size="sm" variant="outline" disabled={(page+1)*25>=(resources.currentData?.total||0)} onClick={()=>{setPage(p=>p+1);onChange('');}}>Next</Button></div></div>;
}
export function CreateButton({kind,parentId,accountId,source}:{kind:Kind;parentId?:string;accountId?:string;source?:Resource}){
  const [open,setOpen]=useState(false);
  return <><Button size="sm" onClick={()=>setOpen(true)}><Plus className="size-4"/>{source?'Redeploy':'Add '+singular[kind].toLowerCase()}</Button>{open&&<CreateDialog kind={kind} parentId={parentId} accountId={accountId} source={source} close={()=>setOpen(false)}/>}</>;
}
function CreateDialog({kind,parentId,accountId,source,close}:{kind:Kind;parentId?:string;accountId?:string;source?:Resource;close:()=>void}){
  const [parent,setParent]=useState(parentId||'');
  const [name,setName]=useState(''),[slug,setSlug]=useState(''),[repository,setRepository]=useState(''),[gitProvider,setGitProvider]=useState('github');
  const [target,setTarget]=useState(kind==='ENVIRONMENT'?'production':'preview'),[value,setValue]=useState(''),[envType,setEnvType]=useState('encrypted');
  const [mode,setMode]=useState(source?'existing':'html'),[deploymentId,setDeploymentId]=useState(source?.remoteId||''),[html,setHtml]=useState('');
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const refresh=useRefresh();
  const submit=async()=>{setBusy(true);setError('');try{
    const result=await request<Result>('/resources','POST',{kind,parentId:parent,name,slug,repository,gitProvider,target,value,envType,deploymentId:mode==='existing'?deploymentId:undefined,html:mode==='html'?html:undefined});
    refresh();toast.success(result.message);if(result.warning)toast.warning(result.warning);close();
  }catch(e){setError(errorText(e));}finally{setBusy(false);}};
  const invalid=!parent||(kind==='TEAM'?!slug.trim():kind==='DEPLOYMENT'?(mode==='existing'?!deploymentId.trim():!html.trim()):!name.trim());
  return <Modal title={source?'Redeploy '+source.name:'Add '+singular[kind].toLowerCase()} description={kind==='DEPLOYMENT'?'Preview is the default. Production can change live traffic. Builds may consume plan usage.':kind==='TEAM'?'Creates a real team in Vercel. Your plan and account permissions determine availability.':kind==='ENVIRONMENT'?'Values are write-only in Cloud Manager. Redeploy to apply changes.':'Creates this resource in the selected Vercel scope.'} busy={busy} close={close} submit={submit} error={error} disabled={invalid} button={source?'Redeploy':'Create'}>
    {!parentId&&<ParentPicker kind={kind} accountId={accountId} value={parent} onChange={setParent}/>}
    {kind==='TEAM'&&<><Field label="Team slug"><Input required value={slug} onChange={e=>setSlug(e.target.value)} placeholder="my-team"/></Field><Field label="Display name (optional)"><Input value={name} onChange={e=>setName(e.target.value)}/></Field></>}
    {kind==='PROJECT'&&<><Field label="Project name"><Input required value={name} onChange={e=>setName(e.target.value)} placeholder="my-app"/></Field><Field label="Git provider"><select className={inputClass} value={gitProvider} onChange={e=>setGitProvider(e.target.value)}><option value="github">GitHub</option><option value="gitlab">GitLab</option><option value="bitbucket">Bitbucket</option></select></Field><Field label="Repository (optional)"><Input value={repository} onChange={e=>setRepository(e.target.value)} placeholder="owner/repository"/></Field><p className="text-xs text-muted-foreground">The Git provider must already be connected to Vercel.</p></>}
    {kind==='DOMAIN'&&<Field label="Domain name"><Input required value={name} onChange={e=>setName(e.target.value)} placeholder="app.example.com"/></Field>}
    {kind==='ENVIRONMENT'&&<><Field label="Variable key"><Input required value={name} onChange={e=>setName(e.target.value)} placeholder="API_URL"/></Field><Field label="Value"><Input type="password" autoComplete="off" value={value} onChange={e=>setValue(e.target.value)}/></Field><Field label="Type"><select className={inputClass} value={envType} onChange={e=>setEnvType(e.target.value)}><option value="encrypted">Encrypted</option><option value="sensitive" disabled={target==='development'}>Sensitive</option><option value="plain">Plain</option></select></Field></>}
    {kind==='DEPLOYMENT'&&<><Field label="Source"><select className={inputClass} value={mode} onChange={e=>setMode(e.target.value)}><option value="html">Inline static HTML</option><option value="existing">Existing deployment</option></select></Field>{mode==='html'?<Field label="index.html"><textarea className={inputClass+' min-h-40 font-mono'} required value={html} onChange={e=>setHtml(e.target.value)} placeholder="<!doctype html>…"/></Field>:<Field label="Deployment ID (of selected project)"><Input required value={deploymentId} onChange={e=>setDeploymentId(e.target.value)} placeholder="dpl_..."/></Field>}</>}
    {(kind==='DEPLOYMENT'||kind==='ENVIRONMENT')&&<Field label="Target environment"><select className={inputClass} value={target} onChange={e=>{setTarget(e.target.value);if(e.target.value==='development'&&envType==='sensitive')setEnvType('encrypted');}}><option value="preview">Preview</option><option value="production">Production</option>{kind==='ENVIRONMENT'&&<option value="development">Development</option>}</select></Field>}
  </Modal>;
}
export function ConfirmDialog({name,title,description,path,method='DELETE',action,close,onSuccess}:{name:string;title:string;description:string;path:string;method?:string;action?:string;close:()=>void;onSuccess?:()=>void}){
  const [confirmation,setConfirmation]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');const refresh=useRefresh();
  const submit=async()=>{setBusy(true);setError('');try{const r=await request<Result>(path,method,{confirmation,action});refresh();toast.success(r.message);if(r.warning)toast.warning(r.warning);close();onSuccess?.();}catch(e){setError(errorText(e));}finally{setBusy(false);}};
  return <Modal title={title} description={description} busy={busy} close={close} submit={submit} error={error} button="Confirm" danger disabled={confirmation!==name}><Field label={'Type '+name+' to confirm'}><Input required value={confirmation} onChange={e=>setConfirmation(e.target.value)}/></Field></Modal>;
}
export function EditDialog({resource:r,close}:{resource:Resource;close:()=>void}){
  const [value,setValue]=useState(r.kind==='ENVIRONMENT'?'':r.name),[busy,setBusy]=useState(false),[error,setError]=useState('');const refresh=useRefresh();
  const submit=async()=>{setBusy(true);setError('');try{const result=await request<Result>('/resources/'+r.id,'PATCH',r.kind==='ENVIRONMENT'?{value}:{name:value});refresh();toast.success(result.message);if(result.warning)toast.warning(result.warning);close();}catch(e){setError(errorText(e));}finally{setBusy(false);}};
  return <Modal title={r.kind==='ENVIRONMENT'?'Replace environment value':'Rename resource'} description={r.kind==='ENVIRONMENT'?'Existing deployments keep their previous values until redeployed.':'Updates the resource in Vercel.'} busy={busy} close={close} submit={submit} error={error}><Field label={r.kind==='ENVIRONMENT'?'New value':'Name'}><Input required={r.kind!=='ENVIRONMENT'} type={r.kind==='ENVIRONMENT'?'password':'text'} autoComplete="off" value={value} onChange={e=>setValue(e.target.value)}/></Field></Modal>;
}
