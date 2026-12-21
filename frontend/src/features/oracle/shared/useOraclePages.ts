import { useCallback,useEffect,useState } from 'react';
import { request, errorText, withQuery } from '../workspace/api';

export interface OraclePage<T>{items:T[];nextPage?:string|null;fetchedAt?:string}
export function useOraclePages<T>(path:string|null, params:Record<string,string>,maxPages=10){
  const key=path?withQuery(path,params):null;
  const [revision,setRevision]=useState(0);
  const [state,setState]=useState<{key:string|null;rows:T[];loading:boolean;error?:string;truncated?:boolean;fetchedAt?:string}>({key:null,rows:[],loading:false});
  const refresh=useCallback(()=>setRevision(v=>v+1),[]);
  useEffect(()=>{
    if(!key||!path)return;
    const controller=new AbortController();
    setState({key,rows:[],loading:true});
    async function load(){
      const rows:T[]=[];let page:string|undefined;let fetchedAt:string|undefined;let count=0;
      const baseParams=Object.fromEntries(new URL(key!,window.location.origin).searchParams.entries());
      do{
        const response=await request<OraclePage<T>>(withQuery(path!,{...baseParams,...(page?{page}:{})}),{signal:controller.signal});
        rows.push(...response.items);fetchedAt=response.fetchedAt??fetchedAt;
        page=response.nextPage??undefined;count++;
      }while(page&&count<maxPages&&!controller.signal.aborted);
      if(!controller.signal.aborted)setState({key,rows,loading:false,truncated:!!page,fetchedAt});
    }
    void load().catch(e=>{if(!controller.signal.aborted)setState({key,rows:[],loading:false,error:errorText(e)});});
    return ()=>controller.abort();
  },[key,path,revision,maxPages]);
  return {...(state.key===key?state:{rows:[] as T[],loading:!!key,error:undefined,truncated:undefined,fetchedAt:undefined}),refresh};
}
