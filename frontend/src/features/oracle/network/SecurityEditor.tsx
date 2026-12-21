import { useState } from 'react';
import { Shield, Plus, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { request,withQuery,errorText } from '../workspace/api';
import { useRequest } from '../workspace/useRequest';
import { Panel,Status,Warning } from '../shared/components/OracleDashboard';

export type PolicyChoice={id:string;name:string;kind:'list'|'nsg'};
type Rule={id:string;direction:string;protocol:string;peer:string;peerType:string;min:number|null;max:number|null;sourceMin:number|null;sourceMax:number|null;icmpType:number|null;icmpCode:number|null;stateless:boolean;description:string|null;editable:boolean;version:string};
type Policy={id:string;name:string;kind:'list'|'nsg';vcnId:string;version:string|null;rules:Rule[]};
export const securityPath=(tenancy:string)=>'/oracle/security/'+encodeURIComponent(tenancy);
const protocolLabel=(p:string)=>({'6':'TCP','17':'UDP','1':'ICMP','58':'ICMPv6','all':'All'} as Record<string,string>)[p]??p;

function RuleDialog({policy,rule,path,onClose,onSaved}:{policy:Policy;rule?:Rule;path:string;onClose:()=>void;onSaved:()=>void}){
  const [direction,setDirection]=useState(rule?.direction??'INGRESS');
  const [protocol,setProtocol]=useState(rule?.protocol??'6');
  const [peerType,setPeerType]=useState(rule?.peerType??'CIDR_BLOCK');
  const [peer,setPeer]=useState(rule?.peer??'');
  const [description,setDescription]=useState(rule?.description??'');
  const [stateless,setStateless]=useState(rule?.stateless??false);
  const [min,setMin]=useState(String(rule?.min??''));
  const [max,setMax]=useState(String(rule?.max??''));
  const [sourceMin,setSourceMin]=useState(String(rule?.sourceMin??''));
  const [sourceMax,setSourceMax]=useState(String(rule?.sourceMax??''));
  const [icmpType,setIcmpType]=useState(String(rule?.icmpType??''));
  const [icmpCode,setIcmpCode]=useState(String(rule?.icmpCode??''));
  const [confirm,setConfirm]=useState(false);
  const [busy,setBusy]=useState(false);
  const ports=['6','17'].includes(protocol),icmp=['1','58'].includes(protocol);
  const unrestricted=direction==='INGRESS'&&peerType==='CIDR_BLOCK'&&['0.0.0.0/0','::/0'].includes(peer.trim());
  const optional=(x:string)=>x===''?null:Number(x);
  async function save(e:React.FormEvent){e.preventDefault();if(!confirm)return;setBusy(true);
    try{await request(path,{method:'POST',body:JSON.stringify({action:rule?'update':'add',ruleId:rule?.id,version:policy.kind==='list'?policy.version:rule?.version,direction,protocol,peerType,peer:peer.trim(),description,stateless,min:ports?optional(min):null,max:ports?optional(max):null,sourceMin:ports?optional(sourceMin):null,sourceMax:ports?optional(sourceMax):null,icmpType:icmp?optional(icmpType):null,icmpCode:icmp?optional(icmpCode):null})});toast.success('Security policy updated');onSaved();onClose();}
    catch(e){toast.error(errorText(e));}finally{setBusy(false);}
  }
  return <Dialog open onOpenChange={open=>{if(!open&&!busy)onClose();}}><DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl"><DialogHeader><DialogTitle>{rule?'Edit':'Add'} network security rule</DialogTitle><DialogDescription>{policy.name} · changes affect every resource using this policy.</DialogDescription></DialogHeader>
    <form onSubmit={save} className="space-y-3"><div className="grid grid-cols-2 gap-3"><label className="text-xs">Direction<select className="oracle-select" value={direction} disabled={!!rule&&policy.kind==='nsg'} onChange={e=>setDirection(e.target.value)}><option>INGRESS</option><option>EGRESS</option></select></label><label className="text-xs">Protocol<select className="oracle-select" value={protocol} onChange={e=>setProtocol(e.target.value)}>{['6','17','1','58','all',...(!['6','17','1','58','all'].includes(protocol)?[protocol]:[])].map(x=><option key={x} value={x}>{protocolLabel(x)}</option>)}</select></label></div>
    <label className="block text-xs">{direction==='INGRESS'?'Source':'Destination'} type<select className="oracle-select" value={peerType} onChange={e=>setPeerType(e.target.value)}><option value="CIDR_BLOCK">CIDR block</option><option value="SERVICE_CIDR_BLOCK">Service CIDR</option>{policy.kind==='nsg'&&<option value="NETWORK_SECURITY_GROUP">Network security group</option>}</select></label>
    <label className="block text-xs">Peer<Input required maxLength={512} value={peer} onChange={e=>setPeer(e.target.value)} placeholder={peerType==='CIDR_BLOCK'?'192.0.2.1/32':peerType==='NETWORK_SECURITY_GROUP'?'ocid1.networksecuritygroup…':'OCI service CIDR label'}/></label>
    {ports&&<div className="grid grid-cols-2 gap-3"><label className="text-xs">Destination port from<Input type="number" min={1} max={65535} value={min} onChange={e=>setMin(e.target.value)}/></label><label className="text-xs">Destination port to<Input type="number" min={1} max={65535} value={max} onChange={e=>setMax(e.target.value)}/></label><label className="text-xs">Source port from<Input type="number" min={1} max={65535} value={sourceMin} onChange={e=>setSourceMin(e.target.value)}/></label><label className="text-xs">Source port to<Input type="number" min={1} max={65535} value={sourceMax} onChange={e=>setSourceMax(e.target.value)}/></label><p className="col-span-2 text-xs text-muted-foreground">Leave both fields blank for any port, or set identical values for one port.</p></div>}
    {icmp&&<div className="grid grid-cols-2 gap-3"><label className="text-xs">ICMP type<Input type="number" min={0} max={255} value={icmpType} onChange={e=>setIcmpType(e.target.value)}/></label><label className="text-xs">ICMP code<Input type="number" min={0} max={255} value={icmpCode} onChange={e=>setIcmpCode(e.target.value)}/></label></div>}
    <label className="block text-xs">Description<Input maxLength={255} value={description} onChange={e=>setDescription(e.target.value)}/></label>
    <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={stateless} onChange={e=>setStateless(e.target.checked)}/>Stateless rule (return traffic requires separate permissions)</label>
    {unrestricted&&<Warning>This rule permits unrestricted internet-source traffic. Prefer a specific trusted CIDR and port.</Warning>}
    <label className="flex items-start gap-2 text-sm"><input className="mt-1" type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)}/>I understand this is a live shared network policy update.</label>
    <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancel</Button><Button disabled={!confirm||busy}>{busy?'Saving…':'Apply rule'}</Button></DialogFooter></form></DialogContent></Dialog>;
}
export default function SecurityEditor({tenancy,region,choice}:{tenancy:string;region:string;choice:PolicyChoice}){
  const path=securityPath(tenancy)+'/policies/'+choice.kind+'/'+encodeURIComponent(choice.id);
  const state=useRequest<Policy>(withQuery(path,{region}));
  const [editing,setEditing]=useState<Rule|'new'|null>(null);
  const [filter,setFilter]=useState('');
  const [busy,setBusy]=useState(false);
  const policy=state.data;
  const mutationPath=withQuery(path+'/rules',{region});
  async function remove(r:Rule){if(!policy||!window.confirm('Remove '+r.direction+' rule '+r.peer+' from '+policy.name+'? This may interrupt connections.'))return;setBusy(true);try{await request(mutationPath,{method:'POST',body:JSON.stringify({action:'delete',ruleId:r.id,version:policy.kind==='list'?policy.version:r.version})});toast.success('Rule removed');state.refresh();}catch(e){toast.error(errorText(e));}finally{setBusy(false);}}
  const range=(a:number|null,b:number|null)=>a==null?'Any':a===b?String(a):a+'–'+b;
  return <Panel title={policy?.name??choice.name} action={<div className="flex items-center gap-2"><Button variant="outline" size="sm" onClick={state.refresh} disabled={state.loading||busy}>Refresh</Button><Button size="sm" disabled={state.loading||busy||!policy} onClick={()=>setEditing('new')}><Plus className="size-4"/>Add rule</Button></div>}><Status loading={state.loading} error={state.error} refresh={state.refresh}/>{policy&&<><div className="flex items-center gap-2 text-xs"><Shield className="size-4 text-emerald-600"/><span>{policy.kind==='list'?'Subnet security list':'Network security group'} · {policy.rules.length} rules</span></div><Input className="max-w-xs" placeholder="Find protocol, address, description…" value={filter} onChange={e=>setFilter(e.target.value)}/><div className="overflow-auto"><table className="oracle-table"><thead><tr>{['Direction','Protocol','Peer','Destination ports','Source ports','Mode','Description','Actions'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{policy.rules.filter(r=>JSON.stringify(r).toLowerCase().includes(filter.toLowerCase())).map(r=><tr key={r.id}><td><span className={r.direction==='INGRESS'?'text-blue-500':'text-emerald-600'}>{r.direction}</span></td><td>{protocolLabel(r.protocol)}{r.icmpType!=null&&' '+r.icmpType+'/'+(r.icmpCode??'*')}</td><td className="max-w-56 break-all">{r.peer}<p className="text-muted-foreground text-xs">{r.peerType}</p></td><td>{range(r.min,r.max)}</td><td>{range(r.sourceMin,r.sourceMax)}</td><td>{r.stateless?'Stateless':'Stateful'}</td><td>{r.description??'—'}</td><td><div className="flex gap-1"><Button size="icon-sm" variant="ghost" disabled={!r.editable||busy||state.loading} aria-label="Edit rule" onClick={()=>setEditing(r)}><Pencil className="size-4"/></Button><Button size="icon-sm" variant="ghost" disabled={busy||state.loading} aria-label="Delete rule" onClick={()=>void remove(r)}><Trash2 className="size-4 text-destructive"/></Button></div></td></tr>)}</tbody></table>{!policy.rules.length&&<Status empty/>}</div>
    {editing&&<RuleDialog path={mutationPath} policy={policy} rule={editing==='new'?undefined:editing} onClose={()=>setEditing(null)} onSaved={state.refresh}/>}</>}</Panel>;
}
export function SubnetSecurity({tenancy,region,subnetId,nsgIds=[]}:{tenancy:string;region:string;subnetId:string;nsgIds?:string[]}){
  const data=useRequest<{name:string;cidr:string;vcnId:string;policies:PolicyChoice[]}>(withQuery(securityPath(tenancy)+'/subnets/'+encodeURIComponent(subnetId),{region}));
  const [selected,setSelected]=useState('');
  const choices=[...(data.data?.policies??[]),...nsgIds.map(id=>({id,name:'NSG '+id.slice(-12),kind:'nsg' as const}))];
  const active=choices.find(x=>x.id===selected);
  return <div className="space-y-2"><Status loading={data.loading} error={data.error} refresh={data.refresh}/><div className="flex flex-wrap items-center gap-2"><span className="text-xs text-muted-foreground">{data.data?.name??'Subnet'} · {data.data?.cidr??'—'}</span><select className="oracle-select max-w-md" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose attached policy</option>{choices.map(c=><option key={c.id} value={c.id}>{c.name} ({c.kind})</option>)}</select></div>{active&&<SecurityEditor key={active.id} tenancy={tenancy} region={region} choice={active}/>}</div>;
}
