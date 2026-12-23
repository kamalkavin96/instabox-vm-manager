import {useState} from 'react';
import {Link} from 'react-router-dom';
import {ExternalLink,MoreHorizontal,Pause,Play,RefreshCw,RotateCcw,ShieldCheck,Trash2,Pencil,XCircle,ArrowUpRight} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {DropdownMenu,DropdownMenuContent,DropdownMenuItem,DropdownMenuSeparator,DropdownMenuTrigger} from '@/components/ui/dropdown-menu';
import {toast} from 'sonner';
import {request,errorText} from '../api/vercelApi';
import {type Resource,type Result,resourcePath} from '../api/types';
import {ConfirmDialog,EditDialog} from './Dialogs';
import {useRefresh} from './shared';
export function safeUrl(value?:string){
  if(!value)return undefined;
  try{const u=new URL(value.startsWith('https://')?value:'https://'+value);if(u.protocol==='https:'&&!u.username&&!u.password&&u.hostname.includes('.'))return u.href;}catch{/* malformed provider URL */}return undefined;
}
export default function ResourceActions({resource:r,detail=false,afterDelete}:{resource:Resource;detail?:boolean;afterDelete?:()=>void}){
  const [dialog,setDialog]=useState(''),[busy,setBusy]=useState(false);const refresh=useRefresh();
  const action=async(action:string)=>{setBusy(true);try{const result=await request<Result>('/resources/'+r.id+'/actions','POST',{action});refresh();toast.success(result.message);if(result.warning)toast.warning(result.warning);}catch(e){toast.error(errorText(e));}finally{setBusy(false);}};
  const missing=r.syncStatus==='MISSING',href=safeUrl(r.url),base='/resources/'+r.id;
  const canCancel=r.kind==='DEPLOYMENT'&&['QUEUED','INITIALIZING','BUILDING'].includes(r.status);
  return <><DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size={detail?'sm':'icon'} className={detail?'whitespace-nowrap':'size-8'} aria-label="More actions"><MoreHorizontal className="size-4"/>{detail?'More actions':null}</Button></DropdownMenuTrigger><DropdownMenuContent align="end" className="w-56">
    {!detail&&<DropdownMenuItem asChild><Link className="whitespace-nowrap" to={resourcePath(r)}><ArrowUpRight className="size-4"/> View details</Link></DropdownMenuItem>}
    {href&&<DropdownMenuItem asChild><a href={href} target="_blank" rel="noreferrer" className="whitespace-nowrap"><ExternalLink className="size-4"/> Open application</a></DropdownMenuItem>}
    <DropdownMenuItem disabled={busy} onSelect={()=>{setBusy(true);void request(base+'/sync','POST').then(()=>{refresh();toast.success('Sync queued');}).catch(e=>toast.error(errorText(e))).finally(()=>setBusy(false));}}><RefreshCw className="size-4"/> Sync resource</DropdownMenuItem>
    {['TEAM','PROJECT','ENVIRONMENT'].includes(r.kind)&&<DropdownMenuItem disabled={missing||busy} onSelect={()=>setDialog('edit')}><Pencil className="size-4"/> {r.kind==='ENVIRONMENT'?'Replace value':'Rename'}</DropdownMenuItem>}
    {r.kind==='PROJECT'&&<DropdownMenuItem disabled={missing||busy} onSelect={()=>setDialog(r.status==='PAUSED'?'unpause':'pause')}>{r.status==='PAUSED'?<Play className="size-4"/>:<Pause className="size-4"/>}{r.status==='PAUSED'?'Resume production':'Pause production'}</DropdownMenuItem>}
    {r.kind==='DEPLOYMENT'&&r.status==='READY'&&r.target==='production'&&<><DropdownMenuItem disabled={missing||busy} onSelect={()=>setDialog('promote')}><ArrowUpRight className="size-4"/> Promote to production</DropdownMenuItem><DropdownMenuItem disabled={missing||busy} onSelect={()=>setDialog('rollback')}><RotateCcw className="size-4"/> Roll back to deployment</DropdownMenuItem></>}
    {canCancel&&<DropdownMenuItem disabled={missing||busy} onSelect={()=>setDialog('cancel')}><XCircle className="size-4"/> Cancel build</DropdownMenuItem>}
    {r.kind==='DOMAIN'&&r.status!=='VERIFIED'&&<DropdownMenuItem disabled={missing||busy} onSelect={()=>void action('verify')}><ShieldCheck className="size-4"/> Verify domain</DropdownMenuItem>}
    <DropdownMenuSeparator/><DropdownMenuItem disabled={missing||busy} className="text-destructive focus:text-destructive" onSelect={()=>setDialog('delete')}><Trash2 className="size-4"/> {r.kind==='DOMAIN'?'Detach domain':'Delete resource'}</DropdownMenuItem>
  </DropdownMenuContent></DropdownMenu>
  {dialog==='edit'&&<EditDialog resource={r} close={()=>setDialog('')}/>}
  {dialog==='delete'&&<ConfirmDialog name={r.name} title={r.kind==='DOMAIN'?'Detach domain':'Delete '+r.kind.toLowerCase()} description={r.kind==='TEAM'||r.kind==='PROJECT'?'This permanently deletes the remote resource and its descendants, then removes local inventory.':r.kind==='DOMAIN'?'Removes the project assignment, not the domain registration.':'This permanently deletes the remote resource.'} path={base} close={()=>setDialog('')} onSuccess={afterDelete}/>}
  {['pause','unpause','cancel','promote','rollback'].includes(dialog)&&<ConfirmDialog name={r.name} title={dialog==='pause'?'Pause production':dialog==='unpause'?'Resume production':dialog==='promote'?'Promote to production':dialog==='rollback'?'Rollback production':'Cancel deployment build'} description="This changes the live Vercel resource. Confirm the exact name to proceed." path={base+'/actions'} method="POST" action={dialog} close={()=>setDialog('')}/>}
  </>;
}
