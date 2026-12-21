import { useEffect,useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { renderRequest,errorMessage } from '../common/api';
import { CopyText,Field,Status,panelClass } from './shared';
import { date } from '../common/types';
interface Receiver {enabled:boolean;configured:boolean;receiverUrl:string}
interface Event {id:string;eventId:string;status:string;receivedAt:string;attempts:number}
export default function WebhookReceiver({ownerId}:{ownerId:string}){
  const [receiver,setReceiver]=useState<Receiver|null>(null);const [events,setEvents]=useState<Event[]>([]);const [secret,setSecret]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState(false);
  const path='/workspaces/'+encodeURIComponent(ownerId);
  useEffect(()=>{const controller=new AbortController();void Promise.all([renderRequest<Receiver>(path+'/webhook-receiver','GET',undefined,controller.signal),renderRequest<Event[]>(path+'/webhook-events','GET',undefined,controller.signal)]).then(([r,e])=>{setReceiver(r);setEvents(e);}).catch(e=>{if(!controller.signal.aborted)setError(errorMessage(e));});return ()=>controller.abort();},[path]);
  const save=async()=>{setBusy(true);setError('');try{setReceiver(await renderRequest<Receiver>(path+'/webhook-receiver','PUT',{signingSecret:secret}));setSecret('');toast.success('Signing secret saved');}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
  return <div className={panelClass+' space-y-3'}><h3 className="font-semibold">Webhook receiver</h3><p className="text-sm text-muted-foreground">Requires a Render Pro or higher workspace and a publicly reachable HTTPS Cloud Manager URL. Register the receiver URL in a Render webhook and copy its signing secret here.</p>
    {receiver&&<><Status value={receiver.enabled?receiver.configured?'ACTIVE':'PENDING':'DISABLED'}/><Field label="Receiver URL"><CopyText value={receiver.receiverUrl}/></Field><Field label="Render signing secret"><Input type="password" autoComplete="off" placeholder="whsec_…" value={secret} onChange={e=>setSecret(e.target.value)}/></Field><div className="flex gap-2"><Button disabled={!receiver.enabled||busy||!secret} onClick={()=>void save()}>Save signing secret</Button><Button variant="outline" onClick={()=>void renderRequest<Event[]>(path+'/webhook-events').then(setEvents).catch(e=>setError(errorMessage(e)))}>Refresh events</Button></div></>}
    {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
    {!!events.length&&<div className="overflow-auto"><table className="w-full text-sm"><thead><tr className="text-left text-muted-foreground"><th className="p-2">Event</th><th className="p-2">Status</th><th className="p-2">Received</th><th className="p-2">Attempts</th></tr></thead><tbody>{events.map(e=><tr key={e.id} className="border-t"><td className="p-2"><CopyText value={e.eventId}/></td><td className="p-2"><Status value={e.status}/></td><td className="p-2">{date(e.receivedAt)}</td><td className="p-2">{e.attempts}</td></tr>)}</tbody></table></div>}
  </div>;
}
