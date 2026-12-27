import { authFetch } from '@/features/auth/api/authTransport';
import {baseApi} from '@/store/api/baseApi';
import {API_BASE_URL} from '@/config/apiConfig';
import type {Account,Query,Page,Detail,Operation,Task} from './types';
const BASE='/azure';
export const azureApi=baseApi.enhanceEndpoints({addTagTypes:['AzureInventory','AzureTasks']}).injectEndpoints({
 endpoints:b=>({
  azureAccounts:b.query<Account[],void>({query:()=>BASE+'/accounts',providesTags:['AzureInventory']}),
  azureAccount:b.query<Account,string>({query:id=>BASE+'/accounts/'+id,providesTags:['AzureInventory']}),
  azureNodes:b.query<Page,Query>({query:params=>({url:BASE+'/nodes',params}),providesTags:['AzureInventory']}),
  azureNode:b.query<Detail,string>({query:id=>BASE+'/nodes/'+id,providesTags:['AzureInventory']}),
  azureOperations:b.query<Operation[],string>({query:id=>BASE+'/nodes/'+id+'/operations',providesTags:['AzureInventory']}),
  azureTasks:b.query<Task[],void>({query:()=>BASE+'/tasks',providesTags:['AzureTasks']})
 })
});
export const {useAzureAccountsQuery,useAzureAccountQuery,useAzureNodesQuery,useAzureNodeQuery,useAzureOperationsQuery,useAzureTasksQuery}=azureApi;
// Credential and template payloads are intentionally not Redux mutations.
export async function request<T>(path:string,method='GET',body?:unknown):Promise<T>{
 const response=await authFetch(API_BASE_URL+BASE+path,{method,cache:'no-store',headers:{Accept:'application/json',...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const raw=await response.text();let value:unknown;try{value=raw?JSON.parse(raw):null;}catch{value=null;}
 if(!response.ok)throw new Error(value&&typeof value==='object'&&'message' in value?String(value.message):'Request failed (HTTP '+response.status+')');
 return value as T;
}
export function message(e:unknown){if(e instanceof Error)return e.message;if(e&&typeof e==='object'&&'data' in e&&e.data&&typeof e.data==='object'&&'message' in e.data)return String(e.data.message);return 'Unable to complete the request.';}
