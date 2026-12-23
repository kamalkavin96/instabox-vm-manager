import {useEffect,useState} from 'react';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {Activity,ExternalLink,Info,ScrollText,RefreshCw} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Tabs,TabsContent,TabsList,TabsTrigger} from '@/components/ui/tabs';
import AppPageHeader from '@/components/common/AppPageHeader';
import {request,useGetVercelResourceQuery} from '../api/vercelApi';
import {date,detail,labels,paths,parentKind,singular,type Kind,type Resource,type EventLine} from '../api/types';
import {CreateButton} from '../components/Dialogs';
import InventoryTable from '../components/InventoryTable';
import ResourceActions,{safeUrl} from '../components/ResourceActions';
import {CopyValue,Dashboard,Empty,ErrorPanel,KindIcon,Loading,Row,Status,SyncButton,SyncHistory,SummaryCards,icons,tabList,tabTrigger} from '../components/shared';
function BuildEvents({id}:{id:string}){
  const [lines,setLines]=useState<EventLine[]>([]),[error,setError]=useState<unknown>(),[busy,setBusy]=useState(false),[version,setVersion]=useState(0);
  useEffect(()=>{const controller=new AbortController();setBusy(true);setError(undefined);
    void request<EventLine[]>('/resources/'+id+'/events','GET',undefined,controller.signal).then(v=>{if(!controller.signal.aborted)setLines(v);}).catch(e=>{if(!controller.signal.aborted)setError(e);}).finally(()=>{if(!controller.signal.aborted)setBusy(false);});
    return ()=>controller.abort();
  },[id,version]);
  return <div className="space-y-3"><div className="flex justify-between"><p className="text-sm text-muted-foreground">Recent build events (up to 100)</p><Button size="sm" variant="outline" disabled={busy} onClick={()=>setVersion(v=>v+1)}><RefreshCw className={'size-4 '+(busy?'animate-spin':'')}/> Refresh</Button></div>{error?<ErrorPanel error={error}/>:busy&&!lines.length?<Loading/>:!lines.length?<Empty>No build events returned.</Empty>:<div className="max-h-[65vh] overflow-auto rounded-md border bg-background p-3 font-mono text-xs">{lines.map((line,i)=><div className="whitespace-pre-wrap break-all py-1" key={i}><span className="mr-2 text-muted-foreground">{line.type}</span>{line.text}</div>)}</div>}</div>;
}
function renderValue(value:unknown){if(value===null||value===undefined||value==='')return '—';return typeof value==='object'?JSON.stringify(value):String(value);}
export default function ResourceDetailsPage({kind}:{kind:Kind}){
  const {id=''}=useParams();const {currentData:r,isLoading,error,refetch}=useGetVercelResourceQuery(id,{skip:!id});
  if(isLoading)return <Loading/>;
  if(error||!r||r.kind!==kind)return <ErrorPanel error={error||new Error('Resource not found')} retry={()=>void refetch()}/>;
  return <ResourceContent key={r.id} resource={r}/>;
}
function ResourceContent({resource:r}:{resource:Resource}){
  const navigate=useNavigate(),parent=parentKind[r.kind];
  const children:Kind[]=r.kind==='TEAM'?['PROJECT']:r.kind==='PROJECT'?['DEPLOYMENT','DOMAIN','ENVIRONMENT']:[];
  const href=safeUrl(r.url),parentPath=parent?'/vercel/'+paths[parent]+'/'+r.parentId:'/vercel/accounts/'+r.accountId;
  return <div className="space-y-4"><AppPageHeader title={r.name} subtitle={r.remoteId} breadcrumb={<><Link to={'/vercel/'+paths[r.kind]} className="hover:underline">Vercel / {labels[r.kind]}</Link> / {r.name}</>} icon={<KindIcon kind={r.kind}/>} metadata={<div className="flex flex-col items-start gap-1"><div className="flex flex-wrap gap-1"><Status value={r.status}/><Status value={r.syncStatus}/></div><span className="text-xs text-muted-foreground">Last sync: {date(r.syncedAt)}</span></div>} actions={<><SyncButton targetId={r.id} path={'/resources/'+r.id+'/sync'}/>{href?<Button variant="outline" size="sm" asChild><a href={href} target="_blank" rel="noreferrer"><ExternalLink className="size-4"/> Open app</a></Button>:<Dashboard/>}{r.kind==='DEPLOYMENT'&&r.syncStatus!=='MISSING'&&<CreateButton kind="DEPLOYMENT" parentId={r.parentId} source={r}/>}<ResourceActions resource={r} detail afterDelete={()=>navigate('/vercel/'+paths[r.kind])}/></>}/>
  {children.length>0&&<SummaryCards parentId={r.id} only={children}/>}
  <Tabs defaultValue="overview"><TabsList className={tabList}><TabsTrigger value="overview" className={tabTrigger}><Info/>Overview</TabsTrigger>{children.map(k=>{const Icon=icons[k];return <TabsTrigger key={k} value={k} className={tabTrigger}><Icon/>{labels[k]}</TabsTrigger>;})}{r.kind==='DEPLOYMENT'&&<TabsTrigger value="events" className={tabTrigger}><ScrollText/> Build events</TabsTrigger>}<TabsTrigger value="activity" className={tabTrigger}><Activity/> Sync history</TabsTrigger></TabsList>
  <TabsContent value="overview"><div className="rounded-md border bg-card"><Row label={singular[r.kind]}>{r.name}</Row><Row label="Account"><Link className="text-primary hover:underline" to={'/vercel/accounts/'+r.accountId}>{r.accountName}</Link></Row><Row label={parent?singular[parent]:'Parent account'}><Link className="text-primary hover:underline" to={parentPath}>{r.parentName}</Link></Row><Row label="Resource ID"><CopyValue value={r.remoteId}/></Row><Row label="Status"><Status value={r.status}/></Row>{href&&<Row label="Application URL"><a className="text-primary hover:underline break-all" href={href} target="_blank" rel="noreferrer">{href}</a></Row>}{r.type&&<Row label="Type">{r.type}</Row>}{r.target&&<Row label="Target">{r.target}</Row>}{r.region&&<Row label="Region">{r.region}</Row>}<Row label="Created">{date(r.remoteCreatedAt)}</Row><Row label="Last sync">{date(r.syncedAt)}</Row>{Object.entries(detail(r)).filter(([key])=>!['createdAt','type','target','regions','readyState','framework','serverlessFunctionRegion'].includes(key)).map(([key,value])=><Row key={key} label={key.replace(/([A-Z])/g,' $1').replace(/^./,s=>s.toUpperCase())}>{renderValue(value)}</Row>)}{r.kind==='ENVIRONMENT'&&<Row label="Value">Hidden · use More actions to replace</Row>}</div></TabsContent>
  {children.map(kind=><TabsContent key={kind} value={kind}><InventoryTable kind={kind} parentId={r.id} accountId={r.accountId} allowCreate={r.syncStatus!=='MISSING'}/></TabsContent>)}
  {r.kind==='DEPLOYMENT'&&<TabsContent value="events"><BuildEvents id={r.id}/></TabsContent>}<TabsContent value="activity"><SyncHistory id={r.id}/></TabsContent>
  </Tabs></div>;
}
