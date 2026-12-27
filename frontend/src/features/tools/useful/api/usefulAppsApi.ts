import { baseApi } from '@/store/api/baseApi';
import type { Page } from '../../apps/api/types';
import type { Catalog, UsefulApp, UsefulAppInput, UsefulQuery } from './types';

const BASE='/tools/useful-apps';
const path=(id:string)=>BASE+'/'+encodeURIComponent(id);
const list={type:'UsefulApps' as const,id:'LIST'};
const item=(id:string)=>({type:'UsefulApps' as const,id});

export const usefulAppsApi=baseApi.enhanceEndpoints({addTagTypes:['UsefulApps']}).injectEndpoints({
  endpoints:builder=>({
    getUsefulApps:builder.query<Page<UsefulApp>,UsefulQuery>({
      query:params=>({url:BASE,params}),providesTags:[list],
    }),
    getUsefulAppsCatalog:builder.query<Catalog,void>({
      query:()=>BASE+'/catalog',providesTags:[list],
    }),
    getUsefulApp:builder.query<UsefulApp,string>({
      query:path,providesTags:(_r,_e,id)=>[item(id)],
    }),
    createUsefulApp:builder.mutation<UsefulApp,UsefulAppInput>({
      query:body=>({url:BASE,method:'POST',body}),invalidatesTags:(_r,e)=>e?[]:[list],
    }),
    updateUsefulApp:builder.mutation<UsefulApp,{id:string;input:UsefulAppInput}>({
      query:({id,input})=>({url:path(id),method:'PUT',body:input}),invalidatesTags:(_r,e,{id})=>e?[]:[list,item(id)],
    }),
    pinUsefulApp:builder.mutation<UsefulApp,{id:string;pinned:boolean;revision:number}>({
      query:({id,...body})=>({url:path(id)+'/pin',method:'PATCH',body}),invalidatesTags:(_r,e,{id})=>e?[]:[list,item(id)],
    }),
    deleteUsefulApp:builder.mutation<void,{id:string;revision:number}>({
      query:({id,revision})=>({url:path(id),method:'DELETE',params:{revision}}),invalidatesTags:(_r,e,{id})=>e?[]:[list,item(id)],
    }),
  }),
});
export const {useGetUsefulAppsQuery,useGetUsefulAppsCatalogQuery,useGetUsefulAppQuery,useCreateUsefulAppMutation,
  useUpdateUsefulAppMutation,usePinUsefulAppMutation,useDeleteUsefulAppMutation}=usefulAppsApi;
