import { useCallback, useEffect, useState } from 'react';
import { request, errorText } from './api';

export function useRequest<T>(path: string | null) {
  const [state,setState]=useState<{path:string|null; data?:T; error?:string; loading:boolean}>({path:null,loading:false});
  const [revision,setRevision]=useState(0);
  const refresh=useCallback(()=>setRevision(x=>x+1),[]);
  useEffect(()=>{
    if(!path)return;
    const controller=new AbortController();
    setState(old=>({path,data:old.path===path?old.data:undefined,loading:true}));
    request<T>(path,{signal:controller.signal}).then(data=>{
      if(!controller.signal.aborted)setState({path,data,loading:false});
    }).catch(e=>{
      if(!controller.signal.aborted)setState({path,error:errorText(e),loading:false});
    });
    return ()=>controller.abort();
  },[path,revision]);
  return {...(state.path===path?state:{loading:!!path,data:undefined,error:undefined}),refresh};
}
