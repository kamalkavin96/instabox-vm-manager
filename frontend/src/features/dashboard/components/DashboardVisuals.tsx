import type { ReactNode } from 'react';
import { Cloud } from 'lucide-react';
import { Link } from 'react-router-dom';
import { navigationGroups } from '@/components/layout/sidebar/sidebar.config';
import ProviderBrandIcon from '@/components/layout/sidebar/ProviderBrandIcon';
import { statusOrder,statusLabels,statusColors,type Status } from '../data/dashboardModel';

export const formatNumber=(n:number)=>new Intl.NumberFormat(undefined,{maximumFractionDigits:1}).format(n);
export const formatDate=(v:number|string)=>new Date(v).toLocaleString();
export function providerName(id:string){return navigationGroups.find(g=>g.id===id)?.title??id;}
export function ProviderMark({id}:{id:string}){
  const group=navigationGroups.find(g=>g.id===id);
  return <span className="inline-flex min-w-0 items-center gap-2">{group?<ProviderBrandIcon group={group}/>:<Cloud size={18}/>}<span className="truncate">{providerName(id)}</span></span>;
}
export function Panel({title,subtitle,action,children,className=''}:{title:string;subtitle?:string;action?:ReactNode;children:ReactNode;className?:string}){
  return <section className={'min-w-0 rounded-xl border bg-card text-card-foreground shadow-sm '+className}><div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"><div><h2 className="text-sm font-semibold">{title}</h2>{subtitle&&<p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}</div>{action}</div><div className="p-4">{children}</div></section>;
}
export function StateBadge({status}:{status:Status}){
  return <span className="inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] whitespace-nowrap"><span aria-hidden className="size-2 rounded-full" style={{backgroundColor:statusColors[status]}}/>{statusLabels[status]}</span>;
}
export function Empty({children}:{children:ReactNode}){return <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">{children}</div>;}
export function InventoryLink({href,children}:{href:string;children:ReactNode}){
  return <Link className="text-xs font-medium text-primary underline-offset-4 hover:underline" to={href}>{children}</Link>;
}
export function StatusChart({counts,onSelect}:{counts:Record<Status,number>;onSelect:(s:Status)=>void}){
  const total=statusOrder.reduce((n,s)=>n+counts[s],0);
  let last=0;
  const stops=total?statusOrder.filter(s=>counts[s]>0).map(s=>{const start=last;last+=counts[s]/total*100;return statusColors[s]+' '+start+'% '+last+'%';}):[];
  return <div className="flex flex-wrap items-center gap-6">
    <div role="img" aria-label={'State distribution: '+statusOrder.map(s=>statusLabels[s]+' '+counts[s]).join(', ')} className="relative grid size-40 shrink-0 place-items-center rounded-full sm:size-44" style={{background:total?'conic-gradient('+stops.join(',')+')':'var(--border)'}}>
      <div className="grid size-[76%] place-content-center rounded-full bg-card text-center"><strong className="text-2xl tabular-nums">{formatNumber(total)}</strong><span className="text-xs text-muted-foreground">analyzed</span></div>
    </div>
    <div className="min-w-[170px] flex-1 space-y-1">{statusOrder.map(s=><button key={s} type="button" onClick={()=>onSelect(s)} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-muted" aria-label={'Filter '+statusLabels[s]}><span className="size-2.5 shrink-0 rounded-full" style={{backgroundColor:statusColors[s]}}/><span className="flex-1">{statusLabels[s]}</span><span className="tabular-nums font-semibold">{formatNumber(counts[s])}</span><span className="w-10 text-right text-muted-foreground">{total?Math.round(counts[s]/total*100):0}%</span></button>)}</div>
  </div>;
}
export function BarChart({items,onSelect,label}:{items:{name:string;count:number}[];onSelect:(name:string)=>void;label:string}){
  const max=Math.max(1,...items.map(i=>i.count));
  return items.length?<div className="space-y-2" aria-label={label}>{items.map(i=><button type="button" key={i.name} onClick={()=>onSelect(i.name)} className="block w-full rounded-md px-1 py-1 text-left hover:bg-muted"><div className="mb-1 flex justify-between gap-3 text-xs"><span className="truncate">{i.name}</span><span className="font-semibold tabular-nums">{formatNumber(i.count)}</span></div><div className="h-2 rounded-full bg-muted"><div className="h-full rounded-full bg-sky-600" style={{width:(i.count/max*100)+'%'}}/></div></button>)}</div>:<Empty>No resource inventory reported yet.</Empty>;
}
