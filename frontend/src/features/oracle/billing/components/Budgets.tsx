import { useState } from 'react';
import { Bell, Plus, Pencil, Trash2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { useOraclePages } from '../../shared/useOraclePages';
import { Panel, Progress, Status, Warning } from '../../shared/components/OracleDashboard';
import { request,errorText } from '../../workspace/api';
import { billPath,money } from '../billing.utils';
import type { Budget,Alert } from '../billing.types';

function BudgetForm({path,budget,close,saved,currency,rate}:{path:string;budget?:Budget;close:()=>void;saved:()=>void;currency:string;rate:number}){
  const [name,setName]=useState(budget?.displayName??'');
  const [amount,setAmount]=useState(String(budget?.amount??''));
  const [busy,setBusy]=useState(false);
  async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);try{
    await request(budget?path+'/'+encodeURIComponent(budget.id):path,{method:budget?'PUT':'POST',body:JSON.stringify({name,amount:Number(amount)})});
    toast.success('Budget saved');saved();close();
  }catch(e){toast.error(errorText(e));}finally{setBusy(false);}}
  return <Dialog open onOpenChange={open=>{if(!open&&!busy)close();}}><DialogContent><DialogHeader><DialogTitle>{budget?'Edit budget':'Create monthly tenancy budget'}</DialogTitle><DialogDescription>Amount must be in your OCI rate card currency. Budgets notify; they do not prevent billing.</DialogDescription></DialogHeader><form className="space-y-3" onSubmit={submit}><label className="block text-xs">Name<Input required maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label><label className="block text-xs">Amount ({currency||'native currency'})<Input required type="number" min="1" max="999999999999" step="1" value={amount} onChange={e=>setAmount(e.target.value)}/></label><div className="text-xs text-muted-foreground">{money(Number(amount),currency,rate)}</div><DialogFooter><Button variant="outline" type="button" disabled={busy} onClick={close}>Cancel</Button><Button disabled={busy||!currency}>{busy?'Saving…':'Save'}</Button></DialogFooter></form></DialogContent></Dialog>;
}
function AlertForm({path,alert,close,saved}:{path:string;alert?:Alert;close:()=>void;saved:()=>void}){
  const [name,setName]=useState(alert?.displayName??'');
  const [type,setType]=useState(alert?.type?.toUpperCase()??'ACTUAL');
  const [threshold,setThreshold]=useState(String(alert?.threshold??80));
  const [recipients,setRecipients]=useState(alert?.recipients??'');
  const [busy,setBusy]=useState(false);
  async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);try{await request(alert?path+'/'+encodeURIComponent(alert.id):path,{method:alert?'PUT':'POST',body:JSON.stringify({name,type,threshold:Number(threshold),recipients})});toast.success('Alert saved');saved();close();}catch(e){toast.error(errorText(e));}finally{setBusy(false);}}
  return <Dialog open onOpenChange={open=>{if(!open&&!busy)close();}}><DialogContent><DialogHeader><DialogTitle>{alert?'Edit':'Add'} percentage alert</DialogTitle><DialogDescription>OCI sends alerts when actual or predicted spending reaches this percentage of the budget.</DialogDescription></DialogHeader><form className="space-y-3" onSubmit={submit}><label className="block text-xs">Name<Input required maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label><label className="block text-xs">Alert type<select className="oracle-select" value={type} onChange={e=>setType(e.target.value)}><option value="ACTUAL">Actual spend</option><option value="FORECAST">Forecast spend</option></select></label><label className="block text-xs">Threshold (%)<Input required type="number" min=".01" max="10000" step=".01" value={threshold} onChange={e=>setThreshold(e.target.value)}/></label><label className="block text-xs">Recipients (comma-separated emails)<Input required maxLength={1000} value={recipients} onChange={e=>setRecipients(e.target.value)}/></label><DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={close}>Cancel</Button><Button disabled={busy}>{busy?'Saving…':'Save'}</Button></DialogFooter></form></DialogContent></Dialog>;
}
function Alerts({path,budget}:{path:string;budget:Budget}){
  const base=path+'/'+encodeURIComponent(budget.id)+'/alerts';
  const data=useOraclePages<Alert>(base,{});
  const [editing,setEditing]=useState<Alert|'new'|null>(null);
  const [busy,setBusy]=useState(false);
  async function remove(a:Alert){if(!window.confirm('Delete alert '+a.displayName+'?'))return;setBusy(true);try{await request(base+'/'+encodeURIComponent(a.id),{method:'DELETE'});data.refresh();toast.success('Alert deleted');}catch(e){toast.error(errorText(e));}finally{setBusy(false);}}
  return <Panel title={'Alerts · '+budget.displayName} action={<Button size="sm" disabled={busy} onClick={()=>setEditing('new')}><Plus className="size-4"/>Add alert</Button>}><Status loading={data.loading} error={data.error} refresh={data.refresh} empty={!data.rows.length}/>{data.truncated&&<Warning>More alerts exist.</Warning>}<div className="divide-y">{data.rows.map(a=><div key={a.id} className="flex flex-wrap items-center gap-2 py-2 text-xs"><Bell className="size-4 text-amber-500"/><div className="min-w-0 flex-1"><p className="font-medium">{a.displayName}</p><p className="break-all text-muted-foreground">{a.recipients||'No recipients returned'}</p></div><span>{a.type} · {a.threshold} {a.thresholdType?.toUpperCase()==='PERCENTAGE'?'%':a.thresholdType}</span><Button size="icon-sm" variant="ghost" disabled={busy||a.thresholdType?.toUpperCase()!=='PERCENTAGE'} aria-label="Edit alert" onClick={()=>setEditing(a)}><Pencil className="size-4"/></Button><Button size="icon-sm" variant="ghost" disabled={busy} aria-label="Delete alert" onClick={()=>void remove(a)}><Trash2 className="size-4 text-destructive"/></Button></div>)}</div>{editing&&<AlertForm path={base} alert={editing==='new'?undefined:editing} close={()=>setEditing(null)} saved={data.refresh}/>}</Panel>;
}
export default function Budgets({tenancy,rate}:{tenancy:string;rate:number}){
  const path=billPath(tenancy)+'/budgets';
  const data=useOraclePages<Budget>(path,{});
  const [currency,setCurrency]=useState('');
  const [editing,setEditing]=useState<Budget|'new'|null>(null);
  const [selected,setSelected]=useState('');
  const [busy,setBusy]=useState(false);
  const active=data.rows.find(x=>x.id===selected);
  async function remove(b:Budget){if(!window.confirm('Delete budget '+b.displayName+' and its alerts?'))return;setBusy(true);try{await request(path+'/'+encodeURIComponent(b.id),{method:'DELETE'});setSelected('');data.refresh();toast.success('Budget deleted');}catch(e){toast.error(errorText(e));}finally{setBusy(false);}}
  const display=(v:number|null)=>currency?money(v,currency,rate):v==null?'—':v.toLocaleString()+' (native)';
  return <div className="space-y-3"><Warning>Confirm the currency of your OCI rate card before creating or editing a budget. Budgets are alerts, not hard spending limits.</Warning><div className="flex flex-wrap items-center gap-2"><label className="flex items-center gap-2 text-xs">Rate card currency<select className="oracle-select" value={currency} onChange={e=>setCurrency(e.target.value)}><option value="">Select verified currency</option><option>USD</option><option>INR</option><option>EUR</option><option>GBP</option></select></label><Button className="ml-auto" size="sm" variant="outline" onClick={data.refresh}><RefreshCw className="size-4"/>Refresh</Button><Button size="sm" disabled={!currency||busy} onClick={()=>setEditing('new')}><Plus className="size-4"/>Create budget</Button></div>
    <Status loading={data.loading} error={data.error} refresh={data.refresh} empty={!data.rows.length}/>{data.truncated&&<Warning>More budgets exist; this list is partial.</Warning>}
    <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">{data.rows.map(b=><Panel key={b.id} title={b.displayName} action={<div className="flex gap-1"><Button variant="ghost" size="icon-sm" disabled={!currency||busy} aria-label="Edit budget" onClick={()=>setEditing(b)}><Pencil className="size-4"/></Button><Button variant="ghost" size="icon-sm" disabled={busy} aria-label="Delete budget" onClick={()=>void remove(b)}><Trash2 className="size-4 text-destructive"/></Button></div>}><div className="flex justify-between gap-2 text-xs"><span>Actual spend</span><strong>{display(b.actualSpend)}</strong></div><Progress value={b.actualSpend??0} max={b.amount}/><div className="flex justify-between gap-2 text-xs"><span>Budget</span><strong>{display(b.amount)}</strong></div><div className="flex justify-between gap-2 text-xs"><span>Forecast</span><strong>{display(b.forecastedSpend)}</strong></div><p className="text-xs text-muted-foreground">{b.resetPeriod??'Budget cycle'} · {b.timeSpendComputed?new Date(b.timeSpendComputed).toLocaleDateString():'No spend timestamp'}</p><Button variant={selected===b.id?'secondary':'outline'} size="sm" className="w-full" onClick={()=>setSelected(b.id)}><Bell className="size-4"/>Manage alerts ({b.alertRuleCount??0})</Button></Panel>)}</div>
    {active&&<Alerts key={active.id} path={path} budget={active}/>}
    {editing&&<BudgetForm path={path} budget={editing==='new'?undefined:editing} close={()=>setEditing(null)} saved={data.refresh} currency={currency} rate={rate}/>}
  </div>;
}
