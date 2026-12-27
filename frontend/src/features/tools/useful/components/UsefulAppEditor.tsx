import { useState,type FormEvent } from 'react';
import { Bookmark, Loader2, Save, Star } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle } from '@/components/ui/dialog';
import AppLogoCrop,{type LogoDraft} from '../../apps/components/AppLogoCrop';
import { errorMessage } from '../../apps/api/toolsAppsApi';
import { useCreateUsefulAppMutation,useUpdateUsefulAppMutation } from '../api/usefulAppsApi';
import type { Category, UsefulApp, UsefulAppInput } from '../api/types';
import { categoryGroups,parseTags,selectClass,toInput } from './catalogPresentation';

export default function UsefulAppEditor({app,categories,onClose,onSaved}:{app?:UsefulApp;categories:Category[];onClose:()=>void;onSaved:()=>void}){
  const [form,setForm]=useState(()=>toInput(app));
  const [tagText,setTagText]=useState(()=>app?.tags.join(', ')??'');
  const [logo,setLogo]=useState<LogoDraft>({action:'KEEP'});
  const [cropPending,setCropPending]=useState(false);
  const [error,setError]=useState('');
  const [create,createState]=useCreateUsefulAppMutation();
  const [update,updateState]=useUpdateUsefulAppMutation();
  const busy=createState.isLoading||updateState.isLoading;
  const patch=<K extends keyof UsefulAppInput>(key:K,value:UsefulAppInput[K])=>setForm(prev=>({...prev,[key]:value}));
  const tags=parseTags(tagText);
  async function save(e:FormEvent){
    e.preventDefault();setError('');
    if(cropPending){setError('Apply or cancel the crop first.');return;}
    if(tags.length>10||tags.some(t=>t.length>48||/[\r\n]/.test(t))){setError('Use up to 10 tags, maximum 48 characters each.');return;}
    if(!categories.some(c=>c.id===form.category)){setError('Choose a predefined category.');return;}
    const input:UsefulAppInput={...form,tags,logoAction:logo.action,...(logo.action==='SET'?{logoPngBase64:logo.png}:{})};
    try{
      if(app)await update({id:app.id,input}).unwrap();else await create(input).unwrap();
      toast.success(app?'Useful app updated':'Useful app added');onSaved();onClose();
    }catch(e){setError(errorMessage(e));}
  }
  return <Dialog open onOpenChange={open=>{if(!open&&!busy)onClose();}}>
    <DialogContent className="sm:max-w-xl max-h-[90dvh] overflow-hidden" showCloseButton={!busy}>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2"><Bookmark size={18} className="text-sky-500"/>{app?'Edit useful app':'Add useful app'}</DialogTitle>
        <DialogDescription>Save a useful website, developer tool or application for quick access.</DialogDescription>
      </DialogHeader>
      <form onSubmit={save} className="min-h-0 flex flex-col gap-3">
        <div className="max-h-[calc(90dvh-200px)] overflow-y-auto pr-1 space-y-3">
          <AppLogoCrop app={app} catalog="useful-apps" draft={logo} onChange={setLogo} onPendingChange={setCropPending} disabled={busy}/>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="min-w-0 space-y-1 text-xs font-medium"><span>Name *</span><Input required maxLength={160} value={form.name} onChange={e=>patch('name',e.target.value)} placeholder="JSON formatter"/></label>
            <label className="min-w-0 space-y-1 text-xs font-medium"><span>Category *</span><select required className={selectClass+' h-9 w-full text-sm'} value={form.category} onChange={e=>patch('category',e.target.value)}><option value="">Select category</option>{categoryGroups(categories).map(([group,values])=><optgroup key={group} label={group}>{values.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</optgroup>)}</select></label>
            <label className="min-w-0 space-y-1 text-xs font-medium sm:col-span-2"><span>URL *</span><Input type="url" required maxLength={2048} value={form.url} onChange={e=>patch('url',e.target.value)} placeholder="https://example.com"/></label>
            <label className="min-w-0 space-y-1 text-xs font-medium sm:col-span-2"><span>Tags (comma separated)</span><Input maxLength={600} value={tagText} onChange={e=>setTagText(e.target.value)} placeholder="json, utilities, free"/></label>
            {tags.length>0&&<div className="sm:col-span-2 flex flex-wrap gap-1">{tags.map(t=><span key={t} className="max-w-full truncate rounded bg-muted px-2 py-0.5 text-[11px] text-muted-foreground" title={t}>{t}</span>)}</div>}
            <label className="min-w-0 space-y-1 text-xs font-medium sm:col-span-2"><span>Description (optional)</span><Textarea maxLength={500} rows={2} value={form.description} onChange={e=>patch('description',e.target.value)} placeholder="What is this useful for?"/></label>
            <label className="sm:col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={form.pinned} onChange={e=>patch('pinned',e.target.checked)}/><Star size={15} className="text-amber-500"/>Favorite</label>
          </div>
        </div>
        {error&&<p role="alert" className="rounded-md border border-red-500/30 bg-red-500/10 p-2 text-xs text-destructive">{error}</p>}
        <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" disabled={busy||cropPending||!categories.length}>{busy?<Loader2 size={15} className="animate-spin"/>:<Save size={15}/>} {app?'Save changes':'Add app'}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
