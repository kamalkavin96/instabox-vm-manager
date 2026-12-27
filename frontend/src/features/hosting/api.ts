import { authFetch } from '@/features/auth/api/authTransport';
import {baseApi} from '@/store/api/baseApi';
import {API_BASE_URL} from '@/config/apiConfig';
import type {Provider,Account,Scope,ResourcePage,ResourceDetail,Query,Operation,Run} from './types';
type Id={provider:Provider;id:string};
export const hostingApi=baseApi.enhanceEndpoints({addTagTypes:['HostingInventory','HostingSync']}).injectEndpoints({
 endpoints:b=>({
  hostingAccounts:b.query<Account[],Provider>({query:p=>'/'+p+'/accounts',providesTags:(_r,_e,p)=>[{type:'HostingInventory',id:p}]}),
  hostingAccount:b.query<Account,Id>({query:({provider,id})=>'/'+provider+'/accounts/'+id,providesTags:(_r,_e,x)=>[{type:'HostingInventory',id:x.provider}]}),
  hostingScopes:b.query<Scope[],{provider:Provider;accountId?:string}>({query:({provider,accountId})=>({url:'/'+provider+'/scopes',params:accountId?{accountId}:undefined}),providesTags:(_r,_e,x)=>[{type:'HostingInventory',id:x.provider}]}),
  hostingScope:b.query<Scope,Id>({query:({provider,id})=>'/'+provider+'/scopes/'+id,providesTags:(_r,_e,x)=>[{type:'HostingInventory',id:x.provider}]}),
  hostingResources:b.query<ResourcePage,Query>({query:({provider,...params})=>({url:'/'+provider+'/resources',params}),providesTags:(_r,_e,x)=>[{type:'HostingInventory',id:x.provider}]}),
  hostingResource:b.query<ResourceDetail,Id>({query:({provider,id})=>'/'+provider+'/resources/'+id,providesTags:(_r,_e,x)=>[{type:'HostingInventory',id:x.provider}]}),
  hostingOperations:b.query<Operation[],Id&{target:'scopes'|'resources'}>({query:({provider,id,target})=>'/'+provider+'/'+target+'/'+id+'/operations'}),
  hostingRuns:b.query<Run[],Provider>({query:p=>'/'+p+'/sync-runs',providesTags:(_r,_e,p)=>[{type:'HostingSync',id:p}]})
 })
});
export const {useHostingAccountsQuery,useHostingAccountQuery,useHostingScopesQuery,useHostingScopeQuery,useHostingResourcesQuery,useHostingResourceQuery,useHostingOperationsQuery,useHostingRunsQuery}=hostingApi;
// Do not store request payloads containing tokens, environment variables or secrets in Redux.
export async function request<T>(p:Provider,path:string,method='GET',body?:unknown,signal?:AbortSignal):Promise<T>{
 const res=await authFetch(API_BASE_URL+'/'+p+path,{method,cache:'no-store',signal,headers:{Accept:'application/json',...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const raw=await res.text();let data:unknown;
 try{data=raw?JSON.parse(raw):null;}catch{data=null;}
 if(!res.ok)throw new Error(data&&typeof data==='object'&&'message' in data?String(data.message):'Request failed (HTTP '+res.status+')');
 return data as T;
}
export function message(e:unknown){if(e instanceof Error)return e.message;if(e&&typeof e==='object'&&'data' in e&&e.data&&typeof e.data==='object'&&'message' in e.data)return String(e.data.message);return 'Unable to complete the request.';}
