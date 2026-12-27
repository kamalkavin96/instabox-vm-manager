import { useState, type FormEvent, type ReactNode } from 'react';
import { AppWindow, Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import type { AppInput,ToolApp } from '../api/types';
import { errorMessage,useCreateToolAppMutation,useUpdateToolAppMutation } from '../api/toolsAppsApi';
import { intervals,toInput } from './appPresentation';
import { Info,ProviderLabel,providerOptions } from './AppShared';
import AppLogoCrop,{type LogoDraft} from './AppLogoCrop';

const selectClass='h-9 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring';
function Field({label,children,wide=false}:{label:string;children:ReactNode;wide?:boolean}){
  return <label className={'min-w-0 space-y-1.5 text-xs font-medium '+(wide?'sm:col-span-2':'')}><span>{label}</span>{children}</label>;
}
export default function AppEditor({app,onClose,onSaved}:{app?:ToolApp;onClose:()=>void;onSaved:(value:ToolApp)=>void}){
  const [form,setForm]=useState(()=>toInput(app));
  const [tagText,setTagText]=useState(()=>app?.tags.join(', ')??'');
  const [error,setError]=useState('');
  const [logo,setLogo]=useState<LogoDraft>({action:'KEEP'});
  const [cropPending,setCropPending]=useState(false);
  const [create,createState]=useCreateToolAppMutation();
  const [update,updateState]=useUpdateToolAppMutation();
  const busy=createState.isLoading||updateState.isLoading;
  const patch=<K extends keyof AppInput>(key:K,value:AppInput[K])=>setForm(prev=>({...prev,[key]:value}));
  const providers=providerOptions();
  const knownProvider=providers.some(p=>p.id===form.providerId);
  async function save(e:FormEvent){
    e.preventDefault();setError('');
    if(cropPending){setError('Apply or cancel the logo crop before saving.');return;}
    const input:AppInput={...form,logoAction:logo.action,...(logo.action==='SET'?{logoPngBase64:logo.png}:{}),tags:[...new Set(tagText.split(',').map(t=>t.trim()).filter(Boolean))]};
    if(input.tags.length>10||input.tags.some(t=>t.length>48)){setError('Use up to 10 tags, maximum 48 characters each.');return;}
    try{
      const result=app?await update({id:app.id,input}).unwrap():await create(input).unwrap();
      toast.success(app?'App updated':'App added');onSaved(result);onClose();
    }catch(e){setError(errorMessage(e));}
  }
  return <Dialog open onOpenChange={open=>{if(!open&&!busy)onClose();}}>
    <DialogContent className="sm:max-w-2xl max-h-[90dvh] overflow-hidden" showCloseButton={!busy}>
      <DialogHeader><DialogTitle className="flex items-center gap-2"><AppWindow size={18}/>{app?'Edit app':'Add self-hosted app'}</DialogTitle><DialogDescription>Save the application and its hosting, access and monitoring information.</DialogDescription></DialogHeader>
      <form onSubmit={save} className="min-h-0 flex flex-col gap-3">
        <div className="max-h-[calc(90dvh-190px)] overflow-y-auto pr-1 space-y-4">
          <AppLogoCrop app={app} draft={logo} onChange={setLogo} onPendingChange={setCropPending} disabled={busy}/>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name *"><Input required maxLength={160} value={form.name} onChange={e=>patch('name',e.target.value)} placeholder="Uptime Kuma"/></Field>
            <Field label="Application URL *"><Input required type="url" maxLength={2048} value={form.url} onChange={e=>patch('url',e.target.value)} placeholder="https://status.example.com"/></Field>
            <Field label="Description" wide><Textarea maxLength={3000} rows={2} className="resize-y" value={form.description} onChange={e=>patch('description',e.target.value)} placeholder="Purpose of this application"/></Field>
            <Field label="Provider"><div className="flex items-center gap-2"><ProviderLabel id={form.providerId}/><select className={selectClass} aria-label="Provider" value={form.providerId} onChange={e=>patch('providerId',e.target.value)}>{!knownProvider&&<option value={form.providerId}>{form.providerId}</option>}{providers.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></div></Field>
            <Field label="Account / organization"><Input maxLength={200} value={form.hostingAccount} onChange={e=>patch('hostingAccount',e.target.value)} placeholder="Account or workspace"/></Field>
            <Field label="Hosted resource"><Input maxLength={240} value={form.hostingResource} onChange={e=>patch('hostingResource',e.target.value)} placeholder="VM, Space, service or container"/></Field>
            <Field label="Region"><Input maxLength={120} value={form.region} onChange={e=>patch('region',e.target.value)} placeholder="Region or location"/></Field>
            <Field label="Environment"><Input maxLength={100} value={form.environment} onChange={e=>patch('environment',e.target.value)} placeholder="Production, staging, development"/></Field>
            <Field label="Category"><Input maxLength={100} value={form.category} onChange={e=>patch('category',e.target.value)} placeholder="Monitoring, CI/CD, databases…"/></Field>
            <Field label="Tags (comma separated)" wide><Input maxLength={600} value={tagText} onChange={e=>setTagText(e.target.value)} placeholder="devops, monitoring, internal"/></Field>
          </div>
          <div className="border-t pt-3 space-y-3">
            <h3 className="text-sm font-semibold">Quick links</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Documentation URL"><Input type="url" maxLength={2048} value={form.docsUrl} onChange={e=>patch('docsUrl',e.target.value)} placeholder="https://docs.example.com"/></Field>
              <Field label="Source repository URL"><Input type="url" maxLength={2048} value={form.repositoryUrl} onChange={e=>patch('repositoryUrl',e.target.value)} placeholder="https://git.example.com/project"/></Field>
              <Field label="Monitoring dashboard URL" wide><Input type="url" maxLength={2048} value={form.monitoringUrl} onChange={e=>patch('monitoringUrl',e.target.value)} placeholder="https://kuma.example.com/status/my-app"/></Field>
            </div>
          </div>
          <div className="border-t pt-3 space-y-3">
            <h3 className="text-sm font-semibold">Health checks</h3>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={form.monitorEnabled} onChange={e=>patch('monitorEnabled',e.target.checked)}/>Enable scheduled HTTP checks</label>
              <select aria-label="Check interval" className={selectClass+' sm:w-36'} disabled={!form.monitorEnabled} value={form.checkIntervalSeconds} onChange={e=>patch('checkIntervalSeconds',Number(e.target.value))}>{intervals.map(i=><option key={i.value} value={i.value}>{i.label}</option>)}</select>
            </div>
            <Field label="Health check URL"><Input type="url" required={form.monitorEnabled} maxLength={2048} value={form.healthUrl} onChange={e=>patch('healthUrl',e.target.value)} placeholder="https://app.example.com/health"/></Field>
            {form.monitorEnabled&&<Info>Checks are enabled only for an exact read-only health URL approved in the backend's <code>TOOLS_HEALTH_ALLOWED_URLS</code> setting. Use an unauthenticated status endpoint; do not put credentials in URLs.{app&&app.healthUrl!==form.healthUrl?' Changing the target starts a new check history series.':''}</Info>}
          </div>
          <label className="flex gap-2 items-center text-sm"><input type="checkbox" checked={form.pinned} onChange={e=>patch('pinned',e.target.checked)}/>Pin to My Apps and main dashboard</label>
        </div>
        {error&&<p role="alert" className="rounded-md border border-red-500/30 bg-red-500/10 p-2 text-xs text-red-700 dark:text-red-300">{error}</p>}
        <DialogFooter><Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancel</Button><Button type="submit" disabled={busy||cropPending}>{busy?<Loader2 size={15} className="animate-spin"/>:<Save size={15}/>} {app?'Save changes':'Add app'}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
