export type Provider = 'amplify' | 'koyeb';
export type Account = {id:string; provider:Provider; name:string; awsAccountId:number|null; createdAt:string; scopes:number};
export type Scope = {id:string; accountId:string; remoteId:string; name:string; syncStatus:string; syncedAt:string|null; syncMessage:string|null};
export type Resource = {id:string; accountId:string; scopeId:string; parentId:string; kind:string; remoteId:string; name:string; status:string|null; syncedAt:string};
export type ResourcePage={content:Resource[]; totalElements:number; totalPages:number; number:number; size:number};
export type ResourceDetail={resource:Resource;detail:unknown};
export type Query={provider:Provider; accountId?:string; scopeId?:string; parentId?:string;kind?:string;search?:string;page?:number;size?:number};
export type Operation={id:string;label:string;destructive:boolean;template:Record<string,unknown>;hint:string};
export type Run={id:string;provider:Provider;accountId:string|null;scopeId:string|null;status:string;startedAt:string;completedAt:string|null;total:number;completed:number;failed:number;message:string|null};
export type ActionResult={result:unknown;syncRunId:string|null;message:string};
export const providerTitle=(p:Provider)=>p==='amplify'?'AWS Amplify':'Koyeb';
export const scopeLabel=(p:Provider)=>p==='amplify'?'Regions':'Organizations';
export const names:Record<string,string>={app:'Apps',branch:'Branches',job:'Deployment jobs',domain:'Domains',webhook:'Webhooks','backend-environment':'Backend environments',project:'Projects',service:'Services',deployment:'Deployments','regional-deployment':'Regional deployments',instance:'Instances',secret:'Secrets',volume:'Volumes',snapshot:'Snapshots'};
export const kinds=(p:Provider)=>p==='amplify'?['app','branch','job','domain','webhook','backend-environment']:['project','app','service','deployment','regional-deployment','instance','domain','secret','volume','snapshot'];
export const children=(p:Provider,kind:string):string[]=>{
 if(kind==='scope')return p==='amplify'?['app']:['project','app','domain','secret','volume','snapshot'];
 if(p==='amplify')return kind==='app'?['branch','domain','webhook','backend-environment']:kind==='branch'?['job']:[];
 return kind==='project'?['app']:kind==='app'?['service','domain']:kind==='service'?['deployment','instance']:kind==='deployment'?['regional-deployment','instance']:[];
};
export function date(value?:string|null){if(!value)return '—';const d=new Date(value);return Number.isNaN(d.valueOf())?'—':d.toLocaleString();}
