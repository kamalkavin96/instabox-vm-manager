import type { AppInput, AppStatus, ToolApp } from '../api/types';

export const APP_STATUS: Record<AppStatus,{label:string;color:string;dot:string}> = {
  UP:{label:'Healthy',color:'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',dot:'bg-emerald-500'},
  DOWN:{label:'Failed check',color:'border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-400',dot:'bg-red-500'},
  DEGRADED:{label:'Restricted / redirect',color:'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400',dot:'bg-amber-500'},
  PENDING:{label:'Awaiting check',color:'border-blue-500/25 bg-blue-500/10 text-blue-700 dark:text-blue-400',dot:'bg-blue-500'},
  BLOCKED:{label:'Approval required',color:'border-orange-500/25 bg-orange-500/10 text-orange-700 dark:text-orange-400',dot:'bg-orange-500'},
  DISABLED:{label:'Not monitored',color:'border-border bg-muted text-muted-foreground',dot:'bg-slate-400'},
};
export const intervals=[{value:60,label:'1 minute'},{value:300,label:'5 minutes'},{value:900,label:'15 minutes'},{value:1800,label:'30 minutes'},{value:3600,label:'1 hour'}];
export const emptyInput=():AppInput=>({
  name:'',url:'',description:'',providerId:'self-hosted',hostingAccount:'',hostingResource:'',region:'',environment:'Production',category:'',tags:[],pinned:false,
  docsUrl:'',repositoryUrl:'',monitoringUrl:'',healthUrl:'',monitorEnabled:false,checkIntervalSeconds:300,
});
export function toInput(a?:ToolApp):AppInput {
  if(!a)return emptyInput();
  return {name:a.name,url:a.url,description:a.description,providerId:a.providerId,hostingAccount:a.hostingAccount,hostingResource:a.hostingResource,
    region:a.region,environment:a.environment,category:a.category,tags:[...a.tags],pinned:a.pinned,docsUrl:a.docsUrl??'',repositoryUrl:a.repositoryUrl??'',
    monitoringUrl:a.monitoringUrl??'',healthUrl:a.healthUrl??'',monitorEnabled:a.monitorEnabled,checkIntervalSeconds:a.checkIntervalSeconds,revision:a.revision};
}
export function safeUrl(raw:string|null|undefined):string|undefined {
  if(!raw)return undefined;
  try {
    const url=new URL(raw);
    if(!['http:','https:'].includes(url.protocol)||url.username||url.password||!url.hostname)return undefined;
    return url.href;
  }catch{return undefined;}
}
export function hostLabel(raw:string):string {
  try{const u=new URL(raw);return u.host+(u.pathname==='/'?'':u.pathname);}
  catch{return raw;}
}
export function dateLabel(value:string|null|undefined):string {
  if(!value)return '—';const d=new Date(value);return Number.isNaN(d.valueOf())?'—':d.toLocaleString();
}
export function latency(value:number|null|undefined):string {
  return value==null||!Number.isFinite(value)?'—':value>=1000?(value/1000).toFixed(2)+' s':Math.round(value)+' ms';
}
