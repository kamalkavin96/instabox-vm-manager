import { useState,type ReactNode } from 'react';
import { Filter,RotateCcw,Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle,DialogTrigger } from '@/components/ui/dialog';
import AppFacetSelect from './AppFacetSelect';
import type { AppFilterOption } from '../api/types';
import { binaryOptions,favoriteOptions,type CommonFilters } from './appCatalogFilters';

export type SetField<T>=<K extends keyof T>(key:K,value:T[K])=>void;
type PopupProps<T extends object>={
  title:string; value:T; defaults:()=>T; activeCount:number; onApply:(value:T)=>void;
  children:(draft:T,setField:SetField<T>)=>ReactNode;
};
export function FilterField({label,children}:{label:string;children:ReactNode}){
  return <label className="flex min-w-0 flex-col gap-1.5 text-xs font-medium"><span>{label}</span>{children}</label>;
}
export const popupSelectClass='h-9 w-full min-w-0 rounded-md border border-input bg-background px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function AppFilterPopup<T extends object>({title,value,defaults,activeCount,onApply,children}:PopupProps<T>){
  const [open,setOpen]=useState(false);
  const [draft,setDraft]=useState<T>(value);
  const setField:SetField<T>=(key,next)=>setDraft(previous=>({...previous,[key]:next}));
  function openChange(next:boolean){
    if(next)setDraft({...value});
    setOpen(next);
  }
  return <Dialog open={open} onOpenChange={openChange}>
    <DialogTrigger asChild>
      <Button type="button" variant={activeCount?'secondary':'outline'} size="lg" aria-label={activeCount?`Filter (${activeCount} active)`:'Filter'}>
        <Filter size={15}/>Filter
        {activeCount>0&&<span className="rounded-full bg-primary px-1.5 text-[10px] leading-4 text-primary-foreground tabular-nums">{activeCount}</span>}
      </Button>
    </DialogTrigger>
    <DialogContent className="max-h-[90dvh] grid-rows-[auto_minmax(0,1fr)_auto] gap-3 sm:max-w-2xl">
      <DialogHeader className="pr-8">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>Choose filters and apply them together. Counts represent the complete inventory.</DialogDescription>
      </DialogHeader>
      <div className="min-h-0 overflow-y-auto pr-1 space-y-4">
        {children(draft,setField)}
      </div>
      <DialogFooter className="sm:items-center sm:justify-between">
        <Button type="button" variant="ghost" onClick={()=>setDraft(defaults())}><RotateCcw size={15}/>Reset filters</Button>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={()=>setOpen(false)}>Cancel</Button>
          <Button type="button" onClick={()=>{onApply(draft);setOpen(false);}}><Check size={15}/>Apply filters</Button>
        </div>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}

const baseFields:AppFilterOption[]=[
  {value:'all',label:'All searchable fields'},{value:'name',label:'Application name'},
  {value:'url',label:'Application URL'},{value:'description',label:'Description'},{value:'tag',label:'Tags'},
];
const managedFields:AppFilterOption[]=[
  {value:'category',label:'Category'},{value:'account',label:'Hosting account'},
  {value:'resource',label:'Hosted resource'},{value:'environment',label:'Environment'},{value:'region',label:'Region'},
];
type CommonProps<T extends CommonFilters>={draft:T;setField:SetField<T>};
export function SearchPrecision<T extends CommonFilters>({draft,setField,managed=false}:CommonProps<T>&{managed?:boolean}){
  const fields=managed?[...baseFields,...managedFields]:baseFields;
  return <section className="space-y-2">
    <h3 className="text-xs font-semibold">Search precision</h3>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <FilterField label="Search in">
        <select aria-label="Search in" className={popupSelectClass} value={draft.searchField} onChange={e=>setField('searchField',e.target.value as T['searchField'])}>
          {fields.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </FilterField>
      <FilterField label="Match type">
        <select aria-label="Match type" className={popupSelectClass} value={draft.searchMatch} onChange={e=>setField('searchMatch',e.target.value as T['searchMatch'])}>
          <option value="contains">Contains text</option><option value="exact">Exact value</option>
        </select>
      </FilterField>
    </div>
    <p className="text-[11px] text-muted-foreground">Exact matches a full field or whole tag; exact URLs preserve letter case. Enter the search term in the main toolbar.</p>
  </section>;
}
export function MetadataFilters<T extends CommonFilters>({draft,setField,total,pinned,withDescription,withLogo}:CommonProps<T>&{total?:number;pinned?:number;withDescription?:number;withLogo?:number}){
  return <>
    <FilterField label="Favorites"><AppFacetSelect label="Filter favorites" allLabel="All apps" value={draft.favorite} options={favoriteOptions(pinned,total)} total={total} className="w-full" onChange={value=>setField('favorite',value as T['favorite'])}/></FilterField>
    <FilterField label="Description"><AppFacetSelect label="Filter description" allLabel="Any description" value={draft.hasDescription} options={binaryOptions('Has description','No description',withDescription,total)} total={total} className="w-full" onChange={value=>setField('hasDescription',value as T['hasDescription'])}/></FilterField>
    <FilterField label="Logo"><AppFacetSelect label="Filter logo" allLabel="Any logo" value={draft.hasLogo} options={binaryOptions('Has logo','No logo',withLogo,total)} total={total} className="w-full" onChange={value=>setField('hasLogo',value as T['hasLogo'])}/></FilterField>
  </>;
}
