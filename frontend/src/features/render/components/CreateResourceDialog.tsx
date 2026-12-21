import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogFooter } from '@/components/ui/dialog';
import { Loader2,Plus,Search,Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useGetRenderOptionsQuery,renderRequest,errorMessage } from '../common/api';
import { kinds,displayLabel } from '../common/types';
import type { Kind,RenderResource,OperationResult } from '../common/types';
import { Field,selectClass,useRefreshRender,DetailRow } from './shared';

type EnvPair={key:string;value:string};
type FormValues=Record<string,string>;
const regions=['singapore','oregon','ohio','virginia','frankfurt'];
const types=['web_service','private_service','background_worker','cron_job','static_site'];
const supported:Kind[]=['PROJECT','ENVIRONMENT','SERVICE','POSTGRES','KEY_VALUE','ENV_GROUP','REGISTRY','WEBHOOK','WORKFLOW'];
const defaults:FormValues={name:'',alias:'',initialEnvironment:'Production',type:'web_service',source:'image',region:'singapore',plan:'free',runtime:'docker',autoDeploy:'off',branch:'',rootDir:'',dockerfile:'Dockerfile',dockerContext:'.',dockerCommand:'',image:'',repo:'',build:'',start:'',health:'',port:'',cron:'0 * * * *',version:'17',databaseName:'',databaseUser:'',maxmemoryPolicy:'',pool:'none',registry:'DOCKER',username:'',token:'',url:'',eventFilter:'',workflowRepo:'',workflowRun:'',protectedStatus:'unprotected',isolation:'false'};
const select=(values:string[])=>values.map(v=><option key={v} value={v}>{displayLabel(v)}</option>);
interface HubImage{name:string;description:string;pulls:number;official:boolean}
function DockerImageSearch({value,onChange}:{value:string;onChange:(v:string)=>void}){
  const [query,setQuery]=useState('');const [results,setResults]=useState<HubImage[]>([]);const [tags,setTags]=useState<string[]>([]);const [chosen,setChosen]=useState('');const [busy,setBusy]=useState(false);const [notice,setNotice]=useState('');
  const search=async()=>{setBusy(true);setNotice('');setResults([]);setChosen('');setTags([]);try{const r=await renderRequest<{items:HubImage[];fallback:boolean}>('/docker-hub/search?q='+encodeURIComponent(query));setResults(r.items);if(r.fallback)setNotice('Hub search unavailable; showing exact matches or suggested repositories.');if(!r.items.length)setNotice('No results. Enter the image manually.');}catch(e){setNotice(errorMessage(e));}finally{setBusy(false);}};
  const choose=async(name:string)=>{setChosen(name);onChange(name+':latest');setTags([]);setBusy(true);try{setTags(await renderRequest<string[]>('/docker-hub/tags?image='+encodeURIComponent(name)));}catch(e){setNotice(errorMessage(e));}finally{setBusy(false);}};
  return <div className="space-y-2 border rounded-md p-3"><Field label="Find image on Docker Hub"><div className="flex gap-2"><Input value={query} onChange={e=>setQuery(e.target.value)} placeholder="e.g. nginx, postgres, prom/prometheus"/><Button type="button" variant="outline" disabled={busy||!query.trim()} onClick={()=>void search()}>{busy?<Loader2 size={15} className="animate-spin"/>:<Search size={15}/>} Search</Button></div></Field>{notice&&<p className="text-xs text-muted-foreground">{notice}</p>}
    {results.length>0&&<div className="border rounded-md max-h-40 overflow-auto divide-y">{results.map(x=><button type="button" key={x.name} disabled={busy} onClick={()=>void choose(x.name)} className="w-full flex flex-col text-left p-2 hover:bg-muted/50"><span className="text-sm font-medium">{x.name} {x.official&&<span className="text-xs text-emerald-600">Official</span>}</span><span className="text-xs text-muted-foreground line-clamp-1">{x.description} {x.pulls>0&&'· '+x.pulls.toLocaleString()+' pulls'}</span></button>)}</div>}
    {chosen&&tags.length>0&&<Field label="Image tag"><select className={selectClass} value={value.startsWith(chosen+':')?value.slice(chosen.length+1):''} onChange={e=>onChange(chosen+':'+e.target.value)}><option value="">Select tag</option>{tags.map(t=><option key={t}>{t}</option>)}</select></Field>}
    <Field label="Image reference"><Input value={value} onChange={e=>onChange(e.target.value)} placeholder="nginx:stable or registry.example.com/my/image:tag"/></Field>
  </div>;
}
export default function CreateResourceDialog({allowedKinds,parent}:{allowedKinds:Kind[];parent:RenderResource}){
  const [open,setOpen]=useState(false);const allowed=allowedKinds.filter(x=>supported.includes(x));
  if(!allowed.length)return null;
  const label=allowed.length===1?'Create '+kinds[allowed[0]].toLowerCase():allowed.includes('POSTGRES')?'Create database':'Create service';
  return <><Button size="sm" onClick={()=>setOpen(true)}><Plus size={15}/>{label}</Button>{open&&<CreateForm allowed={allowed} parent={parent} close={()=>setOpen(false)}/>}</>;
}
function CreateForm({allowed,parent,close}:{allowed:Kind[];parent:RenderResource;close:()=>void}){
  const {data:options=[]}=useGetRenderOptionsQuery();const [kind,setKind]=useState<Kind>(allowed[0]||'SERVICE');const [form,setForm]=useState<FormValues>({...defaults});const [environment,setEnvironment]=useState('');const [pairs,setPairs]=useState<EnvPair[]>([]);const [registryCredential,setRegistryCredential]=useState('');const [ipRules,setIpRules]=useState<{cidrBlock:string;description:string}[]>([]);const [useIpRules,setUseIpRules]=useState(false);const [confirmed,setConfirmed]=useState(false);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  const refresh=useRefreshRender();
  const environments=options.filter(x=>x.kind==='ENVIRONMENT'&&x.ownerId===parent.ownerId&&x.projectId===parent.remoteId&&x.syncStatus==='SYNCED');
  const envId=parent.kind==='ENVIRONMENT'?parent.id:environments.length===1?environments[0].id:environment;
  const needsEnv=parent.kind==='PROJECT'&&kind!=='ENVIRONMENT';
  const service=kind==='SERVICE';const db=kind==='POSTGRES'||kind==='KEY_VALUE';const staticSite=service&&form.type==='static_site';
  const plans=kind==='POSTGRES'?['free','basic_256mb','basic_1gb','basic_4gb','pro_4gb','pro_8gb','pro_16gb','pro_32gb']:kind==='KEY_VALUE'?['free','starter','standard','pro','pro_plus','256mb','1g','5g','10g','20g','40g']:form.type==='web_service'?['free','starter','standard','pro','pro_plus']:['starter','standard','pro','pro_plus'];
  const plan=plans.includes(form.plan)?form.plan:plans[0];
  const update=(key:string,value:string)=>{setForm(prev=>({...prev,[key]:value}));setConfirmed(false);};
  const field=(key:string,label:string,placeholder='',required=false,type='text')=><Field label={label}><Input type={type} autoComplete={type==='password'?'off':undefined} value={form[key]||''} placeholder={placeholder} required={required} onChange={e=>update(key,e.target.value)}/></Field>;
  const choice=(key:string,label:string,values:string[],value=form[key])=><Field label={label}><select className={selectClass} value={value} onChange={e=>update(key,e.target.value)}>{select(values)}</select></Field>;
  const registryOptions=options.filter(x=>x.kind==='REGISTRY'&&x.ownerId===parent.ownerId&&x.syncStatus==='SYNCED');
  function body(){
    const result:Record<string,unknown>={name:form.name.trim()};const envVars=pairs.map(p=>({key:p.key.trim(),value:p.value}));
    if(envVars.some(x=>!x.key)||new Set(envVars.map(x=>x.key)).size!==envVars.length)throw new Error('Environment variable names must be nonempty and unique');
    if(kind==='PROJECT')result.environments=[{name:form.initialEnvironment.trim()}];
    if(kind==='ENVIRONMENT'){result.protectedStatus=form.protectedStatus;result.networkIsolationEnabled=form.isolation==='true';}
    if(kind==='ENV_GROUP')result.envVars=envVars;
    if(db){Object.assign(result,{region:form.region,plan});if(kind==='POSTGRES'){result.version=form.version||'17';if(form.databaseName)result.databaseName=form.databaseName;if(form.databaseUser)result.databaseUser=form.databaseUser;if(form.pool!=='none')result.connectionPool=form.pool;}else if(form.maxmemoryPolicy)result.maxmemoryPolicy=form.maxmemoryPolicy;}
    if(kind==='REGISTRY')Object.assign(result,{registry:form.registry,username:form.username,authToken:form.token});
    if(kind==='WEBHOOK')Object.assign(result,{url:form.url,enabled:true,eventFilter:form.eventFilter.split(',').map(s=>s.trim()).filter(Boolean)});
    if(kind==='WORKFLOW')Object.assign(result,{buildConfig:{repo:form.workflowRepo,runtime:form.runtime,buildCommand:form.build,...(form.branch?{branch:form.branch}:{}),...(form.rootDir?{rootDir:form.rootDir}:{})},runCommand:form.workflowRun,region:form.region,autoDeployTrigger:form.autoDeploy,...(envVars.length?{envVars}:{})});
    if(useIpRules&&(db||kind==='ENVIRONMENT')){
      result.ipAllowList=ipRules.map(i=>({cidrBlock:i.cidrBlock.trim(),description:i.description.trim()}));
      if(ipRules.some(i=>!i.cidrBlock.trim()))throw new Error('Each IP rule requires a CIDR block');
    }
    if(service){
      result.type=form.type;result.autoDeployTrigger=form.autoDeploy;
      if(form.source==='image'&&!staticSite){const ref=form.image.trim();const first=ref.split('/')[0];const imagePath=ref.includes('/')?first.includes('.')||first.includes(':')||first==='localhost'?ref:'docker.io/'+ref:'docker.io/library/'+ref;result.image={imagePath,...(registryCredential?{registryCredentialId:registryCredential}:{})};}
      else {result.repo=form.repo.trim();if(form.branch)result.branch=form.branch;if(form.rootDir)result.rootDir=form.rootDir;}
      const details:Record<string,unknown>={};
      if(staticSite){details.buildCommand=form.build;details.publishPath=form.start;}
      else{
        details.region=form.region;details.plan=plan;details.runtime=form.source==='image'?'image':form.runtime;
        if(form.source==='image'){if(form.dockerCommand)details.envSpecificDetails={dockerCommand:form.dockerCommand};}
        else if(form.runtime==='docker'){details.envSpecificDetails={dockerfilePath:form.dockerfile,dockerContext:form.dockerContext,...(form.dockerCommand?{dockerCommand:form.dockerCommand}:{})};}
        else details.envSpecificDetails={buildCommand:form.build,startCommand:form.start};
      }
      if(form.type==='web_service'&&form.health)details.healthCheckPath=form.health;
      if(useIpRules&&['web_service','static_site'].includes(form.type)){if(ipRules.some(i=>!i.cidrBlock.trim()))throw new Error('Each IP rule requires a CIDR block');details.ipAllowList=ipRules.map(i=>({cidrBlock:i.cidrBlock.trim(),description:i.description.trim()}));}
      if(form.type==='cron_job')details.schedule=form.cron;
      if(form.port&&!staticSite&&['web_service','private_service'].includes(form.type)){
        const port=Number(form.port);if(!Number.isInteger(port)||port<1||port>65535)throw new Error('Port must be between 1 and 65535');
        if(envVars.some(p=>p.key==='PORT'))throw new Error('Configure PORT in either the port field or environment variables, not both');
        envVars.push({key:'PORT',value:form.port});
      }
      if(envVars.length)result.envVars=envVars;result.serviceDetails=details;
    }
    return result;
  }
  const submit=async()=>{setBusy(true);setError('');try{const result=await renderRequest<OperationResult>('/resources/'+parent.id+'/children','POST',{kind,environmentId:needsEnv?envId||null:null,body:body(),confirmed,aliasName:form.alias.trim()||null});toast.success(result.message);refresh();close();}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
  return <Dialog open onOpenChange={v=>{if(!v&&!busy)close();}}><DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>Create {kinds[kind].toLowerCase()}</DialogTitle><DialogDescription>Inside {parent.name}. Render validates workspace permissions, plan limits and configuration.</DialogDescription></DialogHeader><form className="space-y-3" onSubmit={e=>{e.preventDefault();void submit();}}>
    {allowed.length>1&&<Field label="Resource type"><select className={selectClass} value={kind} onChange={e=>{setKind(e.target.value as Kind);setConfirmed(false);}}>{allowed.map(k=><option key={k} value={k}>{kinds[k]}</option>)}</select></Field>}
    {needsEnv&&(environments.length===1?<DetailRow label="Environment">{environments[0].name}</DetailRow>:<Field label="Environment"><select className={selectClass} value={environment} onChange={e=>{setEnvironment(e.target.value);setConfirmed(false);}} required><option value="">{environments.length?'Choose environment':'Create or sync an environment first'}</option>{environments.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>)}
    <div className="grid sm:grid-cols-2 gap-3">{field('name','Resource name','',true)}{(service||db||kind==='WORKFLOW')&&field('alias','Local alias (optional)')}{kind==='PROJECT'&&field('initialEnvironment','Initial environment','Production',true)}</div>{kind==='ENVIRONMENT'&&<div className="grid sm:grid-cols-2 gap-3">{choice('protectedStatus','Protection',['unprotected','protected'])}{choice('isolation','Network isolation (plan dependent)',['false','true'])}</div>}
    {service&&<><div className="grid sm:grid-cols-2 gap-3"><Field label="Service type"><select className={selectClass} value={form.type} onChange={e=>{update('type',e.target.value);if(e.target.value==='static_site')update('source','git');}}>{select(types)}</select></Field>{!staticSite&&choice('source','Deployment source',['image','git'])}</div>
      {form.source==='image'&&!staticSite?<><DockerImageSearch value={form.image} onChange={v=>update('image',v)}/>{registryOptions.length>0&&<Field label="Private registry credential (optional)"><select className={selectClass} value={registryCredential} onChange={e=>setRegistryCredential(e.target.value)}><option value="">Public registry</option>{registryOptions.map(x=><option key={x.id} value={x.remoteId}>{x.name}</option>)}</select></Field>}{field('dockerCommand','Container command override (optional)')}</>:<>
      {field('repo','Git repository URL','https://github.com/owner/repo',true)}<div className="grid sm:grid-cols-2 gap-3">{field('branch','Branch (optional)')}{field('rootDir','Root directory (optional)')}{!staticSite&&choice('runtime','Runtime',['docker','node','python','go','rust','ruby','elixir'])}</div>
      {!staticSite&&form.runtime==='docker'?<div className="grid sm:grid-cols-2 gap-3">{field('dockerfile','Dockerfile path')}{field('dockerContext','Docker build context')}{field('dockerCommand','Container command override (optional)')}</div>:<div className="grid sm:grid-cols-2 gap-3">{field('build','Build command','',true)}{field('start',staticSite?'Publish directory':'Start command','',true)}</div>}</>}
      <div className="grid sm:grid-cols-2 gap-3">{choice('autoDeploy','Auto deploy',['off','commit','checksPass'])}{form.type==='web_service'&&field('health','Health check path','/health')}{['web_service','private_service'].includes(form.type)&&field('port','Container PORT (optional)','10000',false,'number')}{form.type==='cron_job'&&field('cron','Cron schedule (UTC)','0 * * * *',true)}</div>
      {!staticSite&&<p className="text-xs text-muted-foreground">Web services expose a public HTTPS endpoint; private services use Render's private network. Bind the container to 0.0.0.0 and PORT. Host volumes, Docker networks and persistent disks are not provisioned.</p>}
    </>}
    {(db||service&&!staticSite)&&<div className="grid sm:grid-cols-2 gap-3">{choice('region','Region',regions)}{choice('plan','Instance plan',plans,plan)}</div>}
    {kind==='POSTGRES'&&<div className="grid sm:grid-cols-2 gap-3">{field('databaseName','Database name (optional)')}{field('databaseUser','Database user (optional)')}<Field label="PostgreSQL version"><select className={selectClass} value={form.version} onChange={e=>update('version',e.target.value)}>{['14','15','16','17','18','19'].map(v=><option key={v}>{v}</option>)}</select></Field>{choice('pool','Connection pool',['none','pgbouncer'])}</div>}
    {kind==='KEY_VALUE'&&<Field label="Eviction policy"><select className={selectClass} value={form.maxmemoryPolicy} onChange={e=>update('maxmemoryPolicy',e.target.value)}><option value="">Provider default</option>{select(['allkeys_lru','allkeys_lfu','allkeys_random','volatile_lru','volatile_lfu','volatile_ttl','volatile_random','noeviction'])}</select></Field>}
    {kind==='REGISTRY'&&<>{choice('registry','Registry',['DOCKER','GITHUB','GITLAB','AWS_ECR','GOOGLE_ARTIFACT'])}{field('username','Username','',true)}{field('token','Access token','',true,'password')}</>}
    {kind==='WEBHOOK'&&<>{field('url','HTTPS receiver URL','https://',true)}{field('eventFilter','Event types (comma-separated, optional)')}</>}
    {kind==='WORKFLOW'&&<>{field('workflowRepo','Repository URL','https://github.com/owner/repo',true)}<div className="grid sm:grid-cols-2 gap-3">{choice('runtime','Runtime',['docker','node','python','go','rust','ruby','elixir'])}{choice('region','Region',regions)}{field('workflowRun','Run command','',true)}{field('build','Build command','',form.runtime!=='docker')}{field('branch','Branch (optional)')}{field('rootDir','Root directory (optional)')}{choice('autoDeploy','Auto deploy',['off','commit','checksPass'])}</div></>}
    {(db||kind==='ENVIRONMENT'||service&&['web_service','static_site'].includes(form.type))&&<div className="border rounded-md p-3 space-y-2"><label className="flex gap-2 items-center text-sm font-medium"><input type="checkbox" checked={useIpRules} onChange={e=>{setUseIpRules(e.target.checked);setConfirmed(false);}}/> Configure IP allow list (plan dependent)</label>{useIpRules&&<><p className="text-xs text-muted-foreground">Provide allowed CIDR ranges. Empty explicitly sends an empty allow list; leaving configuration unchecked uses Render defaults.</p>{ipRules.map((rule,i)=><div key={i} className="flex gap-2"><Input aria-label="CIDR block" placeholder="192.0.2.10/32" required value={rule.cidrBlock} onChange={e=>{setIpRules(a=>a.map((x,j)=>j===i?{...x,cidrBlock:e.target.value}:x));setConfirmed(false);}}/><Input aria-label="Description" placeholder="Description" value={rule.description} onChange={e=>{setIpRules(a=>a.map((x,j)=>j===i?{...x,description:e.target.value}:x));setConfirmed(false);}}/><Button type="button" size="icon" variant="ghost" aria-label="Remove IP rule" onClick={()=>{setIpRules(a=>a.filter((_,j)=>i!==j));setConfirmed(false);}}><Trash2 size={14}/></Button></div>)}<Button type="button" size="sm" variant="outline" onClick={()=>{setIpRules(a=>[...a,{cidrBlock:'',description:''}]);setConfirmed(false);}}><Plus size={14}/> Add CIDR</Button></>}</div>}
    {(service||kind==='ENV_GROUP'||kind==='WORKFLOW')&&<div className="border rounded-md p-3 space-y-2"><div className="flex justify-between items-center"><span className="text-sm font-medium">Environment variables</span><Button type="button" size="sm" variant="outline" onClick={()=>{setPairs(p=>[...p,{key:'',value:''}]);setConfirmed(false);}}><Plus size={14}/> Add variable</Button></div>{pairs.map((p,i)=><div key={i} className="flex gap-2"><Input aria-label="Variable name" placeholder="KEY" value={p.key} onChange={e=>{setPairs(a=>a.map((x,j)=>j===i?{...x,key:e.target.value}:x));setConfirmed(false);}} required/><Input aria-label="Variable value" type="password" placeholder="Value" value={p.value} onChange={e=>{setPairs(a=>a.map((x,j)=>j===i?{...x,value:e.target.value}:x));setConfirmed(false);}}/><Button type="button" size="icon" variant="ghost" aria-label="Remove variable" onClick={()=>setPairs(a=>a.filter((_,j)=>i!==j))}><Trash2 size={15}/></Button></div>)}</div>}
    {(db||service&&!staticSite)&&plan!=='free'&&<p className="text-xs text-amber-600">This is a paid Render plan. Verify the current cost in Render before proceeding.</p>}
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I confirm creation in {parent.name}, including any provider charges.</label>{error&&<p className="text-sm text-destructive" role="alert">{error}</p>}
    <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={close}>Cancel</Button><Button type="submit" disabled={busy||!confirmed||!form.name.trim()||needsEnv&&!envId||service&&!staticSite&&form.source==='image'&&!form.image.trim()}>{busy&&<Loader2 size={15} className="animate-spin"/>} Create</Button></DialogFooter>
  </form></DialogContent></Dialog>;
}
