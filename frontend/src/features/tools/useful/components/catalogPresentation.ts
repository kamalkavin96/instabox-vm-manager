import type { Category,UsefulApp,UsefulAppInput } from '../api/types';

export const selectClass='h-8 min-w-0 rounded-md border border-input bg-background px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring';
export const groupColors:Record<string,string>={
  Development:'border-blue-500/25 bg-blue-500/10 text-blue-700 dark:text-blue-300',
  Infrastructure:'border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-300',
  Data:'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  Productivity:'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  Resources:'border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300',
};
export function categoryGroups(categories:Category[]){
  const result=new Map<string,Category[]>();
  for(const c of categories){
    const group=result.get(c.group)??[];
    group.push(c);result.set(c.group,group);
  }
  return Array.from(result.entries());
}
export function toInput(app?:UsefulApp):UsefulAppInput{
  return app?{name:app.name,url:app.url,category:app.category,tags:app.tags,description:app.description,pinned:app.pinned,revision:app.revision}
    :{name:'',url:'',category:'',tags:[],description:'',pinned:false};
}
export function parseTags(value:string):string[]{
  const unique=new Map<string,string>();
  for(const part of value.split(',')){
    const t=part.trim();if(t&&!unique.has(t.toLowerCase()))unique.set(t.toLowerCase(),t);
  }
  return Array.from(unique.values());
}
