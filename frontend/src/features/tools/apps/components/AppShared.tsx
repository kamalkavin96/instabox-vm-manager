import { useState,type ReactNode } from 'react';
import { AppWindow, ArrowUpRight, CircleHelp, Cloud, Copy, ExternalLink, Globe, Loader2, Server, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { navigationGroups } from '@/components/layout/sidebar/sidebar.config';
import ProviderBrandIcon from '@/components/layout/sidebar/ProviderBrandIcon';
import type { AppStatus, ToolApp } from '../api/types';
import { APP_STATUS,safeUrl,hostLabel } from './appPresentation';
import { appLogoUrl,type LogoCatalog } from './appLogoUrl';

export const providerOptions=()=>[
  {id:'self-hosted',title:'Self-hosted / local'},
  ...navigationGroups.filter(g=>g.kind!=='workspace').map(g=>({id:g.id,title:g.title})),
  {id:'other',title:'Other provider'},
];
export function providerTitle(id:string) {return providerOptions().find(p=>p.id===id)?.title??id;}
export function ProviderLabel({id}:{id:string}) {
  const group=navigationGroups.find(g=>g.id===id&&g.kind!=='workspace');
  return <span className="inline-flex min-w-0 items-center gap-1.5 text-xs">{group?<ProviderBrandIcon group={group}/>:id==='self-hosted'?<Server size={15} className="text-sky-500"/>:<Cloud size={15} className="text-muted-foreground"/>}<span className="truncate">{providerTitle(id)}</span></span>;
}
function StoredLogo({src,fallback}:{src:string;fallback:ReactNode}){
  const [failed,setFailed]=useState(false);
  return failed?fallback:<img src={src} alt="" aria-hidden="true" loading="lazy" decoding="async" draggable={false} onError={()=>setFailed(true)} className="block h-full w-full object-contain"/>;
}
export function AppIcon({app,size='normal',catalog='apps'}:{app:Pick<ToolApp,'name'|'id'|'logoVersion'>;size?:'small'|'normal'|'large';catalog?:LogoCatalog}){
  const initials=app.name.trim().split(/\s+/).slice(0,2).map(w=>Array.from(w)[0]?.toUpperCase()).join('');
  const palettes=['bg-sky-500/10 text-sky-700 dark:text-sky-300','bg-violet-500/10 text-violet-700 dark:text-violet-300','bg-emerald-500/10 text-emerald-700 dark:text-emerald-300','bg-amber-500/10 text-amber-700 dark:text-amber-300','bg-rose-500/10 text-rose-700 dark:text-rose-300'];
  const color=palettes[Array.from(app.name).reduce((hash,c)=>(hash+c.charCodeAt(0))%palettes.length,0)];
  const src=appLogoUrl(app,catalog);
  return <span className={'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg font-semibold '+(src?'bg-muted':color)+' '+(size==='large'?'size-11 text-lg':size==='small'?'size-7 text-[11px]':'size-8 text-xs')} aria-hidden>{src?<StoredLogo key={src} src={src} fallback={initials||<AppWindow size={18}/>}/>:initials||<AppWindow size={18}/>}</span>;
}
export function HealthBadge({status,stale,running}:{status:AppStatus;stale?:boolean;running?:boolean}){
  const info=APP_STATUS[status]??APP_STATUS.PENDING;
  return <span className="inline-flex max-w-full flex-wrap items-center gap-1"><span className={'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-1 text-[11px] font-medium '+info.color}>{running?<Loader2 className="size-3 animate-spin"/>:<span aria-hidden className={'size-1.5 rounded-full '+info.dot}/>} {running?'Checking':info.label}</span>{stale&&<span className="rounded border border-amber-500/30 px-1.5 py-1 text-[10px] text-amber-700 dark:text-amber-300">Stale</span>}</span>;
}
export const detailsPath=(id:string)=>'/tools/apps/'+encodeURIComponent(id);
export function AppLink({app,className=''}:{app:ToolApp;className?:string}){
  return <Link to={detailsPath(app.id)} className={'font-semibold hover:underline underline-offset-4 '+className}>{app.name}</Link>;
}
export function ExternalButton({url,label='Open app',compact=false}:{url:string|null|undefined;label?:string;compact?:boolean}){
  const href=safeUrl(url);if(!href)return null;
  return <Button asChild variant="outline" size={compact?'icon-sm':'sm'}><a href={href} target="_blank" rel="noopener noreferrer" title={label} aria-label={label}><ExternalLink size={15}/>{!compact&&label}</a></Button>;
}
export async function copyUrl(url:string){
  try{
    if(!navigator.clipboard)throw new Error();
    await navigator.clipboard.writeText(url);toast.success('URL copied');
  }catch{toast.error('Clipboard unavailable. Select and copy the URL from app details.');}
}
export function UrlLine({url}:{url:string|null|undefined}){
  const href=safeUrl(url);
  if(!href||!url)return <span className="text-muted-foreground">—</span>;
  return <span className="flex min-w-0 items-center gap-1"><a href={href} target="_blank" rel="noopener noreferrer" title={url} className="min-w-0 break-all text-primary hover:underline underline-offset-4">{url}<ArrowUpRight size={12} className="ml-1 inline-block"/></a><Button size="icon-sm" variant="ghost" title="Copy URL" aria-label="Copy URL" onClick={()=>void copyUrl(url)}><Copy size={14}/></Button></span>;
}
export function ShortUrl({url}:{url:string}){
  const href=safeUrl(url);return href?<a href={href} target="_blank" rel="noopener noreferrer" title={url} className="block min-w-0 truncate text-xs text-primary hover:underline">{hostLabel(url)}</a>:<span className="text-xs text-muted-foreground">Invalid URL</span>;
}
export function Panel({title,subtitle,action,children,className=''}:{title:string;subtitle?:string;action?:ReactNode;children:ReactNode;className?:string}){
  return <section className={'min-w-0 rounded-xl border bg-card shadow-sm '+className}><div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"><div><h2 className="font-semibold text-sm">{title}</h2>{subtitle&&<p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}</div>{action}</div><div className="p-4">{children}</div></section>;
}
export function EmptyState({title,description,action}:{title:string;description?:string;action?:ReactNode}){
  return <div className="grid min-h-48 place-items-center rounded-lg border border-dashed px-4 py-6 text-center"><div className="max-w-md space-y-2"><Globe size={25} className="mx-auto text-muted-foreground"/><h3 className="text-sm font-semibold">{title}</h3>{description&&<p className="text-sm text-muted-foreground">{description}</p>}{action}</div></div>;
}
export function Info({children}:{children:ReactNode}){
  return <div className="flex items-start gap-2 rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground"><CircleHelp size={15} className="mt-0.5 shrink-0"/><div>{children}</div></div>;
}
export function FavoriteButton({pinned,onClick,disabled=false}:{pinned:boolean;onClick:()=>void;disabled?:boolean}){
  return <Button size="icon-sm" variant="ghost" disabled={disabled} title={pinned?'Unpin app':'Pin app'} aria-label={pinned?'Unpin app':'Pin app'} aria-pressed={pinned} onClick={onClick}><Star size={16} className={pinned?'fill-amber-400 text-amber-500':'text-muted-foreground'}/></Button>;
}
