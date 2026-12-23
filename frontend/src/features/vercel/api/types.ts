export type Kind = 'TEAM' | 'PROJECT' | 'DEPLOYMENT' | 'DOMAIN' | 'ENVIRONMENT';
export interface Account {
  id: string; remoteUserId: string; name: string; username?: string; email?: string;
  defaultTeamId?: string; createdAt: string; syncedAt?: string; syncStatus: string; syncMessage?: string;
}
export interface Resource {
  id: string; parentId: string; accountId: string; teamId: string; projectId?: string; kind: Kind;
  remoteId: string; name: string; status: string; type?: string; url?: string; slug?: string;
  target?: string; region?: string; parentName?: string; accountName?: string;
  detail: string; remoteCreatedAt?: string; syncedAt?: string; syncStatus: string;
}
export interface GridPage {content: Resource[]; total: number; page: number; size: number}
export interface Query {kind?: Kind; accountId?: string; parentId?: string; search?: string; page?: number; size?: number}
export interface Summary {teams:number; projects:number; deployments:number; domains:number; environment:number}
export interface SyncRun {
  id:string; targetId?:string; targetLabel:string; status:string; total:number; completed:number;
  created:number; updated:number; missing:number; failed:number; message?:string; startedAt:string; completedAt?:string;
}
export interface Result {message:string; warning?:string}
export interface EventLine {type:string; text:string; created:string}
export const labels:Record<Kind,string>={TEAM:'Teams',PROJECT:'Projects',DEPLOYMENT:'Deployments',DOMAIN:'Domains',ENVIRONMENT:'Environment variables'};
export const singular:Record<Kind,string>={TEAM:'Team',PROJECT:'Project',DEPLOYMENT:'Deployment',DOMAIN:'Domain',ENVIRONMENT:'Environment variable'};
export const paths:Record<Kind,string>={TEAM:'teams',PROJECT:'projects',DEPLOYMENT:'deployments',DOMAIN:'domains',ENVIRONMENT:'environment'};
export const parentKind:Record<Kind,Kind|undefined>={TEAM:undefined,PROJECT:'TEAM',DEPLOYMENT:'PROJECT',DOMAIN:'PROJECT',ENVIRONMENT:'PROJECT'};
export const kinds=Object.keys(labels) as Kind[];
export const resourcePath=(r:Resource)=>'/vercel/'+paths[r.kind]+'/'+r.id;
export function date(value?:string){if(!value)return '—';const d=new Date(value);return Number.isNaN(d.getTime())?'—':d.toLocaleString();}
export function detail(r:Resource):Record<string,unknown>{try{return JSON.parse(r.detail) as Record<string,unknown>;}catch{return {};}}
