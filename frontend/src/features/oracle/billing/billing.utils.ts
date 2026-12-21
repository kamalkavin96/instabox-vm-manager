import type { UsageRow } from './billing.types';
export const billPath=(tenancy:string)=>'/oracle/billing/'+encodeURIComponent(tenancy);
export const day=(date:Date)=>date.toISOString().slice(0,10);
export function monthBounds(offset=0){const d=new Date();return [day(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+offset,1))),day(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+offset+1,1)))] as const;}
export function money(value:number|null,currency:string|null,rate:number){
  if(value==null||!Number.isFinite(value)||!currency)return '—';
  const format=(n:number,c:string)=>{try{return new Intl.NumberFormat(c==='INR'?'en-IN':'en-US',{style:'currency',currency:c,maximumFractionDigits:2}).format(n);}catch{return n.toFixed(2)+' '+c;}};
  const primary=format(value,currency);
  return rate>0?(currency==='USD'?primary+' / '+format(value*rate,'INR'):currency==='INR'?format(value/rate,'USD')+' / '+primary:primary):primary;
}
export function totals(rows:UsageRow[],forecast=false){
  const result=new Map<string,number>();
  for(const r of rows)if(r.forecast===forecast&&r.currency&&r.amount!=null)result.set(r.currency,(result.get(r.currency)??0)+r.amount);
  return result;
}
export function groups(rows:UsageRow[],key:(r:UsageRow)=>string){const values=new Map<string,number>();for(const r of rows)if(r.amount!=null){const k=key(r);values.set(k,(values.get(k)??0)+r.amount);}return [...values].map(([label,value])=>({label,value}));}
export function exportUsage(rows:UsageRow[]){
  const cols=['start','end','service','region','compartmentId','resourceId','sku','unit','currency','subscriptionId','amount','quantity','forecast'] as const;
  const cell=(v:unknown)=>{let s=String(v??'');if(typeof v==='string'&&/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
  const blob=new Blob([cols.join(',')+'\n'+rows.map(r=>cols.map(c=>cell(r[c])).join(',')).join('\n')],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');const href=URL.createObjectURL(blob);a.href=href;a.download='oracle-usage.csv';a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
}
