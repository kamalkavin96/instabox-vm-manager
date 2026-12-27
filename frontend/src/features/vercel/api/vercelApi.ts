import { authFetch } from '@/features/auth/api/authTransport';
import {baseApi} from '@/store/api/baseApi';
import {API_BASE_URL} from '@/config/apiConfig';
import type {Account,Resource,GridPage,Query,Summary,SyncRun} from './types';

const params=(value:object)=>Object.fromEntries(Object.entries(value).filter(([,v])=>v!==undefined&&v!==null&&v!==''));
export const vercelApi=baseApi.enhanceEndpoints({addTagTypes:['VercelInventory','VercelSync']}).injectEndpoints({
  endpoints:b=>({
    getVercelAccounts:b.query<Account[],void>({query:()=>'/vercel/accounts',providesTags:['VercelInventory']}),
    getVercelAccount:b.query<Account,string>({query:id=>'/vercel/accounts/'+id,providesTags:['VercelInventory']}),
    getVercelResources:b.query<GridPage,Query>({query:q=>({url:'/vercel/resources',params:params(q)}),providesTags:['VercelInventory']}),
    getVercelResource:b.query<Resource,string>({query:id=>'/vercel/resources/'+id,providesTags:['VercelInventory']}),
    getVercelSummary:b.query<Summary,{accountId?:string;parentId?:string}>({query:q=>({url:'/vercel/summary',params:params(q)}),providesTags:['VercelInventory']}),
    getVercelRuns:b.query<SyncRun[],string|void>({query:id=>({url:'/vercel/sync-runs',params:id?{targetId:id}:{}}),providesTags:['VercelSync']}),
    getVercelState:b.query<{busy:boolean},void>({query:()=>'/vercel/sync-state',providesTags:['VercelSync']}),
  }),
});
export const {useGetVercelAccountsQuery,useGetVercelAccountQuery,useGetVercelResourcesQuery,useGetVercelResourceQuery,useGetVercelSummaryQuery,useGetVercelRunsQuery,useGetVercelStateQuery}=vercelApi;

// Secret inputs and potentially sensitive build logs deliberately bypass Redux action payloads.
export async function request<T>(path:string,method='GET',body?:unknown,signal?:AbortSignal):Promise<T>{
  const response=await authFetch(API_BASE_URL+'/vercel'+path,{method,cache:'no-store',signal,headers:{Accept:'application/json','Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
  const raw=await response.text();let data:unknown;
  try{data=raw?JSON.parse(raw):null;}catch{data=null;}
  if(!response.ok)throw new Error(typeof data==='object'&&data!==null&&'message' in data?String(data.message):'Vercel request failed (HTTP '+response.status+')');
  return data as T;
}
export function errorText(error:unknown):string {
  if(error instanceof Error)return error.message;
  if(typeof error==='object'&&error!==null){
    if('data' in error&&typeof error.data==='object'&&error.data!==null&&'message' in error.data)return String(error.data.message);
    if('status' in error)return 'Vercel request failed ('+String(error.status)+')';
  }
  return 'Vercel request failed';
}
