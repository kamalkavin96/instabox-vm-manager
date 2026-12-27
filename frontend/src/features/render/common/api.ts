import { authFetch } from '@/features/auth/api/authTransport';
import { baseApi } from '@/store/api/baseApi';
import { API_BASE_URL } from '@/config/apiConfig';
import type { RenderAccount, RenderResource, RenderOption, InventoryParams, InventoryPage, SyncRun, Operation, Credential } from './types';

const params = (input: object) => Object.fromEntries(Object.entries(input).filter(([,v])=>v!==undefined&&v!==null&&v!==''));
const withAuth = (url:string, query?:object) => ({url:'/render'+url,...(query?{params:params(query)}:{})});

export const renderApi=baseApi.enhanceEndpoints({addTagTypes:['RenderInventory','RenderSync']}).injectEndpoints({
  endpoints: builder=>({
    getRenderAccounts:builder.query<RenderAccount[],void>({query:()=>withAuth('/accounts'),providesTags:['RenderInventory']}),
    getRenderAccount:builder.query<RenderAccount,string>({query:id=>withAuth('/accounts/'+id),providesTags:['RenderInventory']}),
    getRenderResources:builder.query<InventoryPage,InventoryParams>({query:q=>withAuth('/resources',q),providesTags:['RenderInventory']}),
    getRenderResource:builder.query<RenderResource,string>({query:id=>withAuth('/resources/'+id),providesTags:['RenderInventory']}),
    getRenderOptions:builder.query<RenderOption[],void>({query:()=>withAuth('/options'),providesTags:['RenderInventory']}),
    getRenderOperations:builder.query<Operation[],string>({query:id=>withAuth('/resources/'+id+'/operations')}),
    getRenderCredentials:builder.query<Credential[],string>({query:id=>withAuth('/accounts/'+id+'/credentials'),providesTags:['RenderInventory']}),
    getRenderSyncRuns:builder.query<SyncRun[],string|void>({query:targetId=>withAuth('/sync-runs',{targetId}),providesTags:['RenderSync']}),
  })
});
export const {useGetRenderAccountsQuery,useGetRenderAccountQuery,useGetRenderResourcesQuery,useGetRenderResourceQuery,useGetRenderOptionsQuery,useGetRenderOperationsQuery,useGetRenderCredentialsQuery,useGetRenderSyncRunsQuery}=renderApi;

// Credentials, log lines and secret values are intentionally not sent through Redux actions or RTK Query cache.
export async function renderRequest<T>(path:string,method='GET',body?:unknown,signal?:AbortSignal):Promise<T>{
  const response=await authFetch(API_BASE_URL+'/render'+path,{
    method,headers:{'Content-Type':'application/json',Accept:'application/json'},
    ...(body===undefined?{}:{body:JSON.stringify(body)}),cache:'no-store',signal,
  });
  const raw=await response.text();
  let data:unknown=null;
  try{data=raw?JSON.parse(raw):null;}catch{data=null;}
  if(!response.ok){
    const msg=typeof data==='object'&&data!==null&&'message' in data?String(data.message):'Render request failed (HTTP '+response.status+')';
    throw new Error(msg);
  }
  return data as T;
}
export function errorMessage(error:unknown):string{
  if(error instanceof Error)return error.message;
  if(typeof error==='object'&&error!==null){
    if('data' in error&&typeof error.data==='object'&&error.data!==null&&'message' in error.data)return String(error.data.message);
    if('status' in error)return 'Render request failed ('+String(error.status)+')';
  }
  return 'Render request failed';
}
