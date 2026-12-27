import { useState } from 'react';
import { Copy,Ellipsis,ExternalLink,Info,Loader2,Pencil,Star,Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DropdownMenu,DropdownMenuContent,DropdownMenuItem,DropdownMenuSeparator,DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle } from '@/components/ui/dialog';
import { AppIcon,ShortUrl,copyUrl } from '../../apps/components/AppShared';
import { safeUrl } from '../../apps/components/appPresentation';
import { errorMessage } from '../../apps/api/toolsAppsApi';
import type { Category,UsefulApp } from '../api/types';
import { useDeleteUsefulAppMutation,usePinUsefulAppMutation } from '../api/usefulAppsApi';
import { groupColors } from './catalogPresentation';

export type ItemProps={app:UsefulApp;category?:Category;onEdit:()=>void;onDelete:()=>void;onTag:(tag:string)=>void;onCategory:(id:string)=>void;selectedTag:string};
const menuRow='whitespace-nowrap gap-2';

export function UsefulCategoryBadge({app,category,onCategory}:Pick<ItemProps,'app'|'category'|'onCategory'>){
  return <button type="button" onClick={()=>onCategory(app.category)} title={'Filter category: '+(category?.label??app.category)}
    className={'max-w-full truncate rounded border px-1.5 py-0.5 text-[10px] leading-4 font-medium hover:opacity-80 '+(groupColors[category?.group??'']??'border-border bg-muted text-muted-foreground')}>{category?.label??app.category}</button>;
}
export function UsefulTags({app,onTag,selectedTag,compact=false}:Pick<ItemProps,'app'|'onTag'|'selectedTag'>&{compact?:boolean}){
  const shown=compact?app.tags.slice(0,2):app.tags;
  return <div className={'flex min-w-0 items-center gap-1 '+(compact?'overflow-hidden':'flex-wrap')}>
    {shown.map(tag=><button type="button" key={tag} onClick={()=>onTag(tag)} title={'Filter tag: '+tag} aria-pressed={tag.toLowerCase()===selectedTag.toLowerCase()} className={'max-w-[110px] truncate rounded px-1.5 py-0.5 text-[10px] leading-4 hover:bg-primary/15 '+(tag.toLowerCase()===selectedTag.toLowerCase()?'bg-primary/15 text-primary':'bg-muted text-muted-foreground')}>{tag}</button>)}
    {compact&&app.tags.length>shown.length&&<span className="shrink-0 text-[10px] text-muted-foreground" title={app.tags.join(', ')}>+{app.tags.length-shown.length}</span>}
  </div>;
}
function AppName({app}:{app:UsefulApp}){
  const url=safeUrl(app.url);
  return url?<a href={url} target="_blank" rel="noopener noreferrer" title={app.name+' — '+app.url} className="block min-w-0 truncate text-xs font-semibold hover:text-primary hover:underline">{app.name}</a>:<span className="block truncate text-xs font-semibold">{app.name}</span>;
}
function Favorite({app}:{app:UsefulApp}){
  const [pin,{isLoading}]=usePinUsefulAppMutation();
  async function toggle(){try{await pin({id:app.id,pinned:!app.pinned,revision:app.revision}).unwrap();toast.success(app.pinned?'Removed from favorites':'Added to favorites');}catch(e){toast.error(errorMessage(e));}}
  return <Button type="button" size="icon-sm" variant="ghost" className="size-7 shrink-0" disabled={isLoading} title={app.pinned?'Remove favorite':'Add favorite'} aria-label={app.pinned?'Remove favorite':'Add favorite'} aria-pressed={app.pinned} onClick={()=>void toggle()}>{isLoading?<Loader2 size={14} className="animate-spin"/>:<Star size={14} className={app.pinned?'fill-amber-400 text-amber-500':'text-muted-foreground'}/>}</Button>;
}
function Actions({app,onEdit,onDelete}:Pick<ItemProps,'app'|'onEdit'|'onDelete'>){
  const url=safeUrl(app.url);
  return <DropdownMenu>
    <DropdownMenuTrigger asChild><Button size="icon-sm" variant="ghost" className="size-7 shrink-0" title="More options" aria-label={'More options for '+app.name}><Ellipsis size={15}/></Button></DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="w-max min-w-48 max-w-[calc(100vw-1rem)]">
      {url&&<DropdownMenuItem asChild className={menuRow}><a href={url} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} className="text-emerald-500"/>Open application</a></DropdownMenuItem>}
      <DropdownMenuItem onSelect={onEdit} className={menuRow}><Pencil size={15} className="text-sky-500"/>Edit application</DropdownMenuItem>
      <DropdownMenuItem onSelect={()=>void copyUrl(app.url)} className={menuRow}><Copy size={15} className="text-violet-500"/>Copy URL</DropdownMenuItem>
      <DropdownMenuSeparator/>
      <DropdownMenuItem onSelect={onDelete} className={menuRow} variant="destructive"><Trash2 size={15} className="text-red-500"/>Remove bookmark</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>;
}
function DescriptionInfo({app}:{app:UsefulApp}){
  return app.description?<span tabIndex={0} title={app.description} aria-label={app.description} className="shrink-0 text-muted-foreground"><Info size={13}/></span>:null;
}
export function UsefulAppCard(props:ItemProps){
  const {app}=props;
  return <article className="min-w-0 min-h-[100px] rounded-lg border bg-card p-2 transition-colors hover:border-primary/40">
    <div className="flex items-center gap-1.5">
      <AppIcon app={app} size="small" catalog="useful-apps"/>
      <div className="min-w-0 flex-1"><AppName app={app}/><ShortUrl url={app.url}/></div>
      <Favorite app={app}/><Actions {...props}/>
    </div>
    <div className="mt-1.5 flex min-w-0 items-center justify-between gap-1"><UsefulCategoryBadge {...props}/><DescriptionInfo app={app}/></div>
    {!!app.tags.length&&<div className="mt-1"><UsefulTags {...props} compact/></div>}
  </article>;
}
export function UsefulAppRow(props:ItemProps){
  const {app}=props;
  return <tr className="border-b last:border-0 hover:bg-muted/25">
    <td className="min-w-[180px] max-w-[350px] px-2 py-1.5"><div className="flex items-center gap-2"><AppIcon app={app} size="small" catalog="useful-apps"/><div className="min-w-0 flex-1"><AppName app={app}/><ShortUrl url={app.url}/></div><DescriptionInfo app={app}/></div></td>
    <td className="min-w-[120px] px-2 py-1.5"><UsefulCategoryBadge {...props}/></td>
    <td className="min-w-[130px] px-2 py-1.5"><UsefulTags {...props}/></td>
    <td className="w-px whitespace-nowrap px-2 py-1.5"><div className="flex items-center gap-0.5"><Favorite app={app}/><Actions {...props}/></div></td>
  </tr>;
}
export function RemoveUsefulApp({app,onClose,onDeleted}:{app:UsefulApp;onClose:()=>void;onDeleted:()=>void}){
  const [remove,{isLoading}]=useDeleteUsefulAppMutation();
  const [error,setError]=useState('');
  async function confirm(){setError('');try{await remove({id:app.id,revision:app.revision}).unwrap();toast.success('Bookmark removed');onDeleted();onClose();}catch(e){setError(errorMessage(e));}}
  return <Dialog open onOpenChange={v=>{if(!v&&!isLoading)onClose();}}><DialogContent showCloseButton={!isLoading}>
    <DialogHeader><DialogTitle>Remove {app.name}?</DialogTitle><DialogDescription>Only the saved bookmark and logo will be removed. The external application will not be affected.</DialogDescription></DialogHeader>
    {error&&<p role="alert" className="text-xs text-destructive">{error}</p>}
    <DialogFooter><Button variant="outline" disabled={isLoading} onClick={onClose}>Cancel</Button><Button variant="destructive" disabled={isLoading} onClick={()=>void confirm()}>{isLoading?<Loader2 size={15} className="animate-spin"/>:<Trash2 size={15}/>}Remove</Button></DialogFooter>
  </DialogContent></Dialog>;
}
