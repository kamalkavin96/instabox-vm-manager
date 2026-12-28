import { useRef,useState } from 'react';
import { Copy,ExternalLink,Loader2,Pencil,Star,Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle } from '@/components/ui/dialog';
import { AppIcon,ShortUrl,copyUrl } from '../../apps/components/AppShared';
import { dateLabel,safeUrl } from '../../apps/components/appPresentation';
import { errorMessage } from '../../apps/api/toolsAppsApi';
import type { Category,UsefulApp } from '../api/types';
import { useDeleteUsefulAppMutation,usePinUsefulAppMutation } from '../api/usefulAppsApi';
import { groupColors } from './catalogPresentation';

export type ItemProps={app:UsefulApp;category?:Category;onEdit:()=>void;onDelete:()=>void;onTag:(tag:string)=>void;onCategory:(id:string)=>void;selectedTag:string};

export function UsefulCategoryBadge({app,category,onCategory}:Pick<ItemProps,'app'|'category'|'onCategory'>){
  return <button type="button" onClick={()=>onCategory(app.category)} title={'Filter category: '+(category?.label??app.category)}
    className={'max-w-full truncate rounded border px-1.5 py-0.5 text-[11px] font-medium hover:border-primary/50 '+(groupColors[category?.group??'']??'border-border bg-muted text-muted-foreground')}>{category?.label??app.category}</button>;
}
export function UsefulTags({app,onTag,selectedTag}:Pick<ItemProps,'app'|'onTag'|'selectedTag'>){
  if(!app.tags.length)return null;
  const active=app.tags.find(tag=>tag.toLowerCase()===selectedTag.toLowerCase());
  const shown=app.tags.slice(0,3);
  // Keep the selected tag visible even when it is outside the first three.
  if(active&&!shown.includes(active))shown[shown.length-1]=active;
  const hidden=app.tags.length-shown.length;
  return <>
    {shown.map(tag=><button type="button" key={tag} onClick={()=>onTag(tag.toLowerCase())} title={'Filter tag: '+tag} aria-pressed={tag.toLowerCase()===selectedTag.toLowerCase()}
      className={'max-w-full truncate rounded px-1.5 py-0.5 text-[11px] hover:bg-primary/15 '+(tag.toLowerCase()===selectedTag.toLowerCase()?'bg-primary/15 text-primary':'bg-muted text-muted-foreground')}>{tag}</button>)}
    {hidden>0&&<span className="shrink-0 text-[10px] text-muted-foreground" title={app.tags.join(', ')}>+{hidden}</span>}
  </>;
}
function AppName({app}:{app:UsefulApp}){
  const url=safeUrl(app.url);
  const nameClass='block min-w-0 truncate text-sm font-semibold';
  return url?<a href={url} target="_blank" rel="noopener noreferrer" title={app.name+' — '+app.url} className={nameClass+' hover:text-primary hover:underline'}>{app.name}</a>:<span className={nameClass} title={app.name}>{app.name}</span>;
}
function Favorite({app}:{app:UsefulApp}){
  const [pin,{isLoading}]=usePinUsefulAppMutation();
  async function toggle(){try{await pin({id:app.id,pinned:!app.pinned,revision:app.revision}).unwrap();toast.success(app.pinned?'Removed from favorites':'Added to favorites');}catch(e){toast.error(errorMessage(e));}}
  return <Button type="button" size="icon-sm" variant="ghost" className="shrink-0" disabled={isLoading} title={app.pinned?'Remove favorite':'Add favorite'} aria-label={app.pinned?'Remove favorite: '+app.name:'Add favorite: '+app.name} aria-pressed={app.pinned} onClick={()=>void toggle()}>
    {isLoading?<Loader2 size={15} className="animate-spin"/>:<Star size={15} className={app.pinned?'fill-amber-400 text-amber-500':'text-muted-foreground'}/>}
  </Button>;
}
function Actions({app,onEdit,onDelete}:Pick<ItemProps,'app'|'onEdit'|'onDelete'>){
  const url=safeUrl(app.url);
  return <div className="flex shrink-0 items-center gap-0.5">
    {url?<Button variant="outline" size="icon-sm" asChild><a href={url} target="_blank" rel="noopener noreferrer" title="Open app" aria-label={'Open '+app.name}><ExternalLink size={15}/></a></Button>
      :<Button type="button" variant="outline" size="icon-sm" disabled title="Invalid application URL" aria-label={'Open '+app.name}><ExternalLink size={15}/></Button>}
    <Button type="button" size="icon-sm" variant="ghost" title="Edit app" aria-label={'Edit '+app.name} onClick={onEdit}><Pencil size={15}/></Button>
    <Button type="button" size="icon-sm" variant="ghost" className="text-destructive hover:text-destructive hover:bg-destructive/10" title="Delete bookmark" aria-label={'Delete '+app.name} onClick={onDelete}><Trash2 size={15}/></Button>
    <Button type="button" size="icon-sm" variant="ghost" title="Copy URL" aria-label={'Copy URL for '+app.name} disabled={!url} onClick={()=>void copyUrl(app.url)}><Copy size={15}/></Button>
  </div>;
}
function Description({app}:{app:UsefulApp}){
  return app.description?<p className="line-clamp-1 break-words text-[11px] text-muted-foreground" title={app.description}>{app.description}</p>:null;
}
function CategoryAndTags(props:ItemProps){
  return <div className="flex min-w-0 flex-wrap items-center gap-1">
    <UsefulCategoryBadge {...props}/>
    <UsefulTags {...props}/>
  </div>;
}
export function UsefulAppCard(props:ItemProps){
  const {app}=props;
  return <article className="flex min-w-0 flex-col rounded-xl border bg-card p-3 shadow-sm transition-colors hover:border-primary/30">
    <div className="flex min-w-0 items-start gap-2">
      <AppIcon app={app} catalog="useful-apps"/>
      <div className="min-w-0 flex-1"><AppName app={app}/><ShortUrl url={app.url}/></div>
      <Favorite app={app}/>
    </div>
    <div className="mt-2 flex-1 space-y-2">
      <Description app={app}/>
      <CategoryAndTags {...props}/>
    </div>
    <div className="mt-2 flex min-w-0 flex-wrap items-center justify-between gap-1 border-t pt-2">
      <span className="min-w-0 flex-1 truncate text-[11px] text-muted-foreground" title={'Updated '+dateLabel(app.updatedAt)}>{dateLabel(app.updatedAt)}</span>
      <Actions {...props}/>
    </div>
  </article>;
}
export function UsefulAppRow(props:ItemProps){
  const {app}=props;
  return <tr className="border-b last:border-0 hover:bg-muted/25">
    <td className="min-w-[190px] max-w-[300px] p-3">
      <div className="flex items-start gap-2"><AppIcon app={app} catalog="useful-apps"/><div className="min-w-0 flex-1"><AppName app={app}/><ShortUrl url={app.url}/><Description app={app}/></div></div>
    </td>
    <td className="min-w-[160px] max-w-[300px] px-3 py-2"><CategoryAndTags {...props}/></td>
    <td className="whitespace-nowrap px-3 py-2 text-[11px] text-muted-foreground">{dateLabel(app.updatedAt)}</td>
    <td className="w-px px-3 py-2"><div className="flex items-center gap-0.5"><Favorite app={app}/><Actions {...props}/></div></td>
  </tr>;
}
export function RemoveUsefulApp({app,onClose,onDeleted}:{app:UsefulApp;onClose:()=>void;onDeleted:()=>void}){
  const [remove,{isLoading}]=useDeleteUsefulAppMutation();
  const [error,setError]=useState('');
  const pending=useRef(false);
  async function confirm(){
    if(pending.current)return;
    pending.current=true;setError('');
    try{await remove({id:app.id,revision:app.revision}).unwrap();toast.success('Bookmark deleted');onDeleted();onClose();}
    catch(e){setError(errorMessage(e));}
    finally{pending.current=false;}
  }
  return <Dialog open onOpenChange={v=>{if(!v&&!pending.current&&!isLoading)onClose();}}>
    <DialogContent showCloseButton={!isLoading}>
      <DialogHeader>
        <DialogTitle>Delete {app.name}?</DialogTitle>
        <DialogDescription>This permanently removes the saved bookmark and its logo from Useful Apps. The external application itself will not be affected.</DialogDescription>
      </DialogHeader>
      <div className="flex min-w-0 items-center gap-3 rounded-lg border bg-muted/30 p-3">
        <AppIcon app={app} size="large" catalog="useful-apps"/>
        <div className="min-w-0"><p className="break-words text-sm font-semibold">{app.name}</p><p className="break-all text-xs text-muted-foreground">{app.url}</p></div>
      </div>
      {error&&<p role="alert" className="text-xs text-destructive">{error}</p>}
      <DialogFooter><Button type="button" variant="outline" disabled={isLoading} onClick={onClose}>Cancel</Button><Button type="button" variant="destructive" disabled={isLoading} onClick={()=>void confirm()}>{isLoading?<Loader2 className="animate-spin"/>:<Trash2/>}{isLoading?'Deleting…':'Delete bookmark'}</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
