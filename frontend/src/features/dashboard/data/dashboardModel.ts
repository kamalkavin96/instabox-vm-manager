/** Pure dashboard contract. No provider payloads, credentials, or URLs are kept. */
export type Row = Record<string, unknown>;
export type Role = 'resource' | 'account' | 'scope' | 'auxiliary';
export type Status = 'ready' | 'inactive' | 'transition' | 'attention' | 'unknown' | 'unreported';
export type Metric = { id: string; label: string; unit: string; value: number };
export type Resource = {
  key: string; provider: string; source: string; role: Role; category: string;
  name: string; status: Status; rawStatus: string; region: string; syncedAt: string;
  href: string; detailHref?: string; alerts: string[]; metrics: Metric[]; reference?: string;
};
export type Part = {
  id: string; label: string; role: Role; category: string; href: string;
  field?: string; unwrap?: string; names?: string[]; state?: string[]; detail?: (row: Row) => string | undefined; referenceField?: string;
  classify?: (row: Row) => Status; regions?: string[];
  alerts?: (row: Row, now: number) => string[]; metrics?: (row: Row) => Metric[];
};
export type Source = {
  path: string; params?: Record<string, string>; paged?: boolean; parts: Part[];
};
export type Adapter = { id: string; sources: Source[]; notes?: string[] };
export type SourceResult = {
  id: string; label: string; role: Role; category: string; href: string;
  rows: Resource[]; total: number | null; error?: string; partial: boolean;
};
export type Snapshot = { provider: string; fetchedAt: number; sources: SourceResult[] };
export const statusOrder: Status[] = ['ready','inactive','transition','attention','unknown','unreported'];
export const statusLabels: Record<Status,string> = {
  ready:'Ready / active',inactive:'Stopped / inactive',transition:'In progress',
  attention:'Needs attention',unknown:'Unknown state',unreported:'No state reported',
};
export const statusColors: Record<Status,string> = {
  ready:'#16a34a',inactive:'#64748b',transition:'#2563eb',attention:'#dc2626',
  unknown:'#ca8a04',unreported:'#a1a1aa',
};
export function object(value: unknown): Row {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Row : {};
}
export function str(row: Row, ...fields: string[]): string {
  for (const field of fields) {
    const value = row[field];
    if (typeof value === 'string' && value.trim()) return value.trim().slice(0, 300);
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return '';
}
export function num(row: Row, field: string): number | undefined {
  const v = row[field];
  if (typeof v === 'number' && Number.isFinite(v) && v >= 0) return v;
  if (typeof v === 'string' && v.trim() && /^\d+(\.\d+)?$/.test(v)) {
    const n = Number(v); if (Number.isFinite(n)) return n;
  }
  return undefined;
}
export function dateValue(value: string): number { return value ? Date.parse(value) : NaN; }
export function stateMap(raw: string, groups: Partial<Record<Status, string[]>>): Status {
  const v = raw.trim().toUpperCase().replace(/[\s-]+/g,'_');
  if (!v) return 'unknown';
  for (const status of statusOrder) if (groups[status]?.includes(v)) return status;
  return 'unknown';
}
export const metric = (id: string,label: string,unit: string,value: number | undefined): Metric[] =>
  value !== undefined && Number.isFinite(value) && value >= 0 ? [{id,label,unit,value}] : [];
export const product = (a: number | undefined,b: number | undefined) => a === undefined || b === undefined ? undefined : a*b;
export const expiryAlert = (value: string, now: number, subject: string): string[] => {
  const time = dateValue(value); if (!Number.isFinite(time)) return [];
  return time <= now ? [subject+' expired'] : time <= now+30*86400000 ? [subject+' expires within 30 days'] : [];
};
export function normalize(provider: string, part: Part, value: unknown, index: number, now: number): Resource {
  const original = object(value);
  const row = part.unwrap ? object(original[part.unwrap]) : original;
  const rawStatus = part.state ? str(row,...part.state) : '';
  const status = part.classify ? part.classify(row) : part.state ? 'unknown' : 'unreported';
  const alerts = part.alerts?.(row,now) ?? [];
  const sync = str(row,'syncStatus').toUpperCase();
  const syncedAt = str(row,'syncedAt','lastSyncedAt','lastSyncAt');
  if (['FAILED','ERROR','UNAVAILABLE'].includes(sync)) alerts.push('Inventory sync '+sync.toLowerCase());
  const time = dateValue(syncedAt);
  if (Number.isFinite(time) && now-time > 86400000) alerts.push('Inventory not synced in 24 hours');
  const name = str(row,...(part.names ?? []),'name','displayName','title','username','id','remoteId') || part.label+' #'+(index+1);
  // Use only known app routes, never provider URL/token fields.
  const id = str(row,'id','containerId','imageId','networkId','volumeName','portId','portNumber','remoteId','resourceId','machineId','name');
  const machine = str(row,'machineId') || str(original,'machineId');
  return {
    key: [provider,part.id,machine,id || index,index].join(':'),
    provider,source:part.id,role:part.role,category:part.category,name,status,rawStatus,
    region:str(row,...(part.regions ?? ['region','regionName','location','cloudName'])),
    syncedAt: Number.isFinite(time) ? syncedAt : '',
    href:part.href,detailHref:part.detail?.(row),reference:part.referenceField?str(row,part.referenceField):undefined,alerts:[...new Set(alerts)],metrics:part.metrics?.(row) ?? [],
  };
}
export type ReadResult = { data: unknown } | { error: string };
export type Reader = (path: string, params: Record<string,string>, signal: AbortSignal) => Promise<ReadResult>;
const PAGE_SIZE = 100, MAX_PAGES = 5, MAX_ARRAY_ROWS = 1000;
function failed(part: Part,error: string): SourceResult {
  return {id:part.id,label:part.label,role:part.role,category:part.category,href:part.href,rows:[],total:null,error,partial:true};
}
function shape(data: unknown, part: Part, paged: boolean): { rows: unknown[]; total: number | null } | undefined {
  const row = object(data);
  const list = part.field ? row[part.field] : paged ? row.content : Array.isArray(row.data) ? row.data : data;
  if (!Array.isArray(list)) return undefined;
  // Total is exact only if returned explicitly (page) or the full list is received.
  const total = paged ? (num(row,'totalElements') ?? num(row,'total') ?? null) : list.length;
  return {rows:list,total};
}
export async function collectSource(provider: string, source: Source, read: Reader, signal: AbortSignal, now: number): Promise<SourceResult[]> {
  const result = source.parts.map(p=>failed(p,'Not loaded'));
  const seen = source.parts.map(()=>new Set<string>());
  const allPages = source.paged ? MAX_PAGES : 1;
  for (let page=0;page<allPages;page++) {
    if (signal.aborted) break;
    let res: ReadResult;
    try {
      res = await read(source.path,{...source.params,...(source.paged?{page:String(page),size:String(PAGE_SIZE)}:{})},signal);
    } catch { res={error:'Request interrupted'}; }
    if ('error' in res) {
      for (const r of result) {r.error=res.error;r.partial=true;}
      break;
    }
    let more = false;
    source.parts.forEach((p,i)=>{
      const data=shape(res.data,p,!!source.paged);
      const out=result[i];
      if (!data) {out.error='Unexpected inventory response';out.partial=true;return;}
      if (page===0) out.total=data.total;
      else if (out.total!==null && data.total!==null && out.total!==data.total) {
        out.error='Inventory changed during pagination';out.partial=true;return;
      }
      if (out.error && page>0) return;
      out.error=undefined;
      for (const value of data.rows.slice(0,source.paged?PAGE_SIZE:MAX_ARRAY_ROWS)) {
        const obj=object(value), row=p.unwrap?object(obj[p.unwrap]):obj;
        const id=str(row,'id','containerId','imageId','networkId','volumeName','portId','portNumber','remoteId','resourceId','machineId');
        const machine=str(row,'machineId') || str(obj,'machineId');
        const unique = id ? machine+'|'+id : '';
        if (unique && seen[i].has(unique)) continue;
        if (unique) seen[i].add(unique);
        out.rows.push(normalize(provider,p,value,out.rows.length,now));
      }
      const desired=out.total;
      const pageInfo=object(res.data);
      const serverPageSize=num(pageInfo,'size') ?? PAGE_SIZE;
      const pages=num(pageInfo,'totalPages');
      const next=!!source.paged && data.rows.length>0 && (
        desired!==null ? out.rows.length<desired : pages!==undefined ? page+1<pages : data.rows.length>=serverPageSize
      );
      out.partial = desired===null || out.rows.length!==desired;
      if (next) more=true;
    });
    if (!more) break;
  }
  return result;
}
export async function collectProvider(adapter: Adapter, read: Reader, signal: AbortSignal): Promise<Snapshot> {
  const sources: SourceResult[]=[];
  const now=Date.now();
  // Isolate source failures; one provider never prevents another from updating.
  for (const source of adapter.sources) {
    if (signal.aborted) {sources.push(...source.parts.map(p=>failed(p,'Request cancelled')));continue;}
    try {sources.push(...await collectSource(adapter.id,source,read,signal,now));}
    catch {sources.push(...source.parts.map(p=>failed(p,'Could not process inventory')));}
  }
  return {provider:adapter.id,fetchedAt:Date.now(),sources};
}
export function counts(rows: Resource[]) {
  const result: Record<Status,number>={ready:0,inactive:0,transition:0,attention:0,unknown:0,unreported:0};
  for (const row of rows) result[row.status]++;
  return result;
}
export function inventoryTotal(sources: SourceResult[],role: Role) {
  return sources.filter(s=>s.role===role).reduce((sum,s)=>sum+(s.total ?? s.rows.length),0);
}
export function aggregateMetrics(rows: Resource[]) {
  const map = new Map<string,Metric & {reported:number}>();
  for (const row of rows) for (const m of row.metrics) {
    const key=m.id+'|'+m.unit; const current=map.get(key);
    if (current) {current.value+=m.value;current.reported++;}
    else map.set(key,{...m,reported:1});
  }
  return [...map.values()].sort((a,b)=>a.label.localeCompare(b.label));
}
/** FIFO network budget shared across all provider queries. */
export function createRequestLimiter(max=4) {
  let active=0;
  const queue: (()=>void)[]=[];
  const pump=()=>{while(active<max&&queue.length){active++;queue.shift()?.();}};
  return (task:()=>Promise<ReadResult>):Promise<ReadResult> => new Promise(resolve=>{
    queue.push(()=>{
      Promise.resolve().then(task).then(resolve,()=>resolve({error:'Request failed'})).finally(()=>{active--;pump();});
    });
    pump();
  });
}

/** Optional live Hub repository scan. Count account/repository records, not unique public repos. */
export async function collectHubRepositories(snapshot:Snapshot,read:Reader,signal:AbortSignal):Promise<Snapshot>{
  const accounts=snapshot.sources.find(s=>s.id==='accounts');
  if(!accounts)return snapshot;
  const accountIds=[...new Set(accounts.rows.map(r=>r.reference).filter((s):s is string=>!!s))];
  const limit=20;
  const sources:SourceResult[]=[];
  for(const kind of ['models','datasets'] as const){
    const p:Part={id:kind,label:kind==='models'?'Models':'Datasets',role:'resource',category:kind==='models'?'ML models':'Datasets',href:'/huggingface/'+kind,names:['modelId','id']};
    const source:SourceResult={id:p.id,label:p.label,role:p.role,category:p.category,href:p.href,rows:[],total:0,partial:false};
    const accountCoverage=accounts.partial||!!accounts.error||accountIds.length<accounts.rows.length||accountIds.length>limit;
    let failedCount=0,successful=0;
    for(const accountId of accountIds.slice(0,limit)){
      if(signal.aborted){failedCount++;continue;}
      let result:ReadResult;
      try{result=await read('/huggingface/manage/'+kind+'/account/'+encodeURIComponent(accountId),{},signal);}
      catch{result={error:'Request failed'};}
      if('error' in result||!Array.isArray(result.data)){failedCount++;continue;}
      successful++;
      source.total=(source.total??0)+result.data.length;
      const accountPart:Part={...p,detail:r=>{
        const name=str(r,'modelId','id');const i=name.indexOf('/');
        return i>0?'/huggingface/'+kind+'/'+encodeURIComponent(accountId)+'/'+encodeURIComponent(name.slice(0,i))+'/'+encodeURIComponent(name.slice(i+1)):undefined;
      }};
      for(const value of result.data.slice(0,MAX_ARRAY_ROWS)){
        const row=normalize('huggingface',accountPart,value,source.rows.length,Date.now());
        source.rows.push(row);
      }
    }
    if(!successful&&(accountCoverage||failedCount))source.total=null;
    source.partial=accountCoverage||failedCount>0||source.rows.length!==source.total;
    if(failedCount)source.error=failedCount+' account request(s) failed';
    else if(accountCoverage)source.error='Account scan incomplete (maximum 20 accounts)';
    sources.push(source);
  }
  return {...snapshot,fetchedAt:Date.now(),sources:[...snapshot.sources,...sources]};
}
