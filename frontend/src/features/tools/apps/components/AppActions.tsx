import { useState } from 'react';
import { Activity, Copy, Ellipsis, Loader2, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DropdownMenu,DropdownMenuContent,DropdownMenuItem,DropdownMenuSeparator,DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle } from '@/components/ui/dialog';
import type { ToolApp } from '../api/types';
import { errorMessage,useDeleteToolAppMutation,usePinToolAppMutation,useCheckToolAppMutation } from '../api/toolsAppsApi';
import { copyUrl,detailsPath,FavoriteButton } from './AppShared';

export function PinAction({app}:{app:ToolApp}){
  const [pin,{isLoading}]=usePinToolAppMutation();
  async function change(){try{await pin({id:app.id,pinned:!app.pinned,revision:app.revision}).unwrap();toast.success(app.pinned?'App unpinned':'App pinned');}catch(e){toast.error(errorMessage(e));}}
  return <FavoriteButton pinned={app.pinned} onClick={()=>void change()} disabled={isLoading}/>;
}
export function CheckButton({app,onAccepted}:{app:ToolApp;onAccepted?:()=>void}){
  const [check,{isLoading}]=useCheckToolAppMutation();
  async function run(){try{const r=await check(app.id).unwrap();toast.success(r.message);onAccepted?.();}catch(e){toast.error(errorMessage(e));}}
  const disabled=!app.monitorEnabled||!app.probeAllowed||app.probeRunning||isLoading;
  return <Button size="sm" variant="outline" onClick={()=>void run()} disabled={disabled} title={!app.monitorEnabled?'Enable health monitoring first':!app.probeAllowed?'Approve the health URL on the backend':'Run a health check'}>{app.probeRunning||isLoading?<Loader2 size={14} className="animate-spin"/>:<Activity size={14}/>} {app.probeRunning?'Checking…':'Check now'}</Button>;
}
export function AppMenu({app,onEdit,onDelete}:{app:ToolApp;onEdit:()=>void;onDelete:()=>void}){
  return <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={'More actions for '+app.name}><Ellipsis size={16}/></Button></DropdownMenuTrigger><DropdownMenuContent align="end" className="w-max min-w-56 max-w-[calc(100vw-1rem)]">
    <DropdownMenuItem className="whitespace-nowrap gap-2" onSelect={onEdit}><Pencil size={15} className="text-sky-500"/>Edit app</DropdownMenuItem>
    <DropdownMenuItem className="whitespace-nowrap gap-2" asChild><Link to={detailsPath(app.id)+'?tab=monitoring'}><Activity size={15} className="text-emerald-500"/>Monitoring</Link></DropdownMenuItem>
    <DropdownMenuItem className="whitespace-nowrap gap-2" onSelect={()=>void copyUrl(app.url)}><Copy size={15} className="text-violet-500"/>Copy application URL</DropdownMenuItem>
    <DropdownMenuSeparator/><DropdownMenuItem onSelect={onDelete} variant="destructive" className="whitespace-nowrap gap-2"><Trash2 size={15} className="text-red-500"/>Remove from My Apps</DropdownMenuItem>
  </DropdownMenuContent></DropdownMenu>;
}
export function DeleteAppDialog({app,onClose,onDeleted}:{app:ToolApp;onClose:()=>void;onDeleted:()=>void}){
  const [remove,{isLoading}]=useDeleteToolAppMutation();
  const [error,setError]=useState('');
  async function confirm(){setError('');try{await remove({id:app.id,revision:app.revision}).unwrap();toast.success('App removed from your catalog');onDeleted();onClose();}catch(e){setError(errorMessage(e));}}
  return <Dialog open onOpenChange={open=>{if(!open&&!isLoading)onClose();}}><DialogContent showCloseButton={!isLoading}><DialogHeader><DialogTitle>Remove {app.name}?</DialogTitle><DialogDescription>This removes the local app entry and its recorded check history. It does not stop, delete or modify the hosted application.</DialogDescription></DialogHeader>{error&&<p className="text-xs text-destructive" role="alert">{error}</p>}<DialogFooter><Button variant="outline" disabled={isLoading} onClick={onClose}>Cancel</Button><Button variant="destructive" disabled={isLoading} onClick={()=>void confirm()}>{isLoading?<Loader2 size={15} className="animate-spin"/>:<Trash2 size={15}/>} Remove</Button></DialogFooter></DialogContent></Dialog>;
}
