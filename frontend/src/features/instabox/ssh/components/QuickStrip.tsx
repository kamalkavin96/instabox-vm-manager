import { useEffect, useRef, useState } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { LibraryItem } from '../types/library.types';
import { ItemIcon } from './LibraryDialog';

export default function QuickStrip({items, onRun, onMore, disabled, label}: Readonly<{
  items:LibraryItem[];onRun:(item:LibraryItem)=>void;onMore:()=>void;disabled:boolean;label:string;
}>) {
  const host=useRef<HTMLDivElement>(null);
  const measure=useRef<HTMLDivElement>(null);
  const [count,setCount]=useState(0);
  useEffect(()=>{
    const h=host.current,m=measure.current;
    if(!h||!m)return;
    const fit=()=>{
      let width=0,n=0;
      for(const el of Array.from(m.children)){
        const next=el.getBoundingClientRect().width+4;
        if(width+next>Math.max(0,h.clientWidth-100))break;
        width+=next;n++;
      }
      setCount(n);
    };
    const observer=new ResizeObserver(fit);observer.observe(h);observer.observe(m);fit();
    return()=>observer.disconnect();
  },[items]);
  const button=(item:LibraryItem,hidden=false)=><Button key={item.id} size="xs" variant="outline" className="shrink-0 max-w-44 border-sky-500/20" title={item.content} tabIndex={hidden?-1:undefined} disabled={disabled} onClick={hidden?undefined:()=>onRun(item)}><ItemIcon icon={item.icon}/><span className="truncate">{item.kind==='shortcut'?item.content:item.name}</span></Button>;
  return <div ref={host} className="relative flex min-w-0 flex-1 items-center gap-1 overflow-hidden">
    <div ref={measure} aria-hidden="true" className="absolute pointer-events-none invisible flex w-max items-center gap-1">{items.map(item=>button(item,true))}</div>
    <div className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden">{items.slice(0,count).map(item=>button(item))}</div>
    <Button size="xs" variant="ghost" className="shrink-0 text-sky-700 dark:text-sky-300" title={label} onClick={onMore}><MoreHorizontal className="size-4"/> {items.length>count?'More '+(items.length-count):'Manage'}</Button>
  </div>;
}
