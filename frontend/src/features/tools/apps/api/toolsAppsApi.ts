import { baseApi } from '@/store/api/baseApi';
import type { AppInput, ToolApp, Page, ListQuery, Summary, History, AppFilters } from './types';

const BASE='/tools/apps';
const appPath=(id:string)=>BASE+'/'+encodeURIComponent(id);
const appTag=(id:string)=>({type:'ToolsApps' as const,id});
const listTag=appTag('LIST');
const historyTag=(id:string)=>({type:'ToolsAppChecks' as const,id});
const tags=(id:string)=>[appTag(id),listTag,historyTag(id)];

export const toolsAppsApi=baseApi.enhanceEndpoints({addTagTypes:['ToolsApps','ToolsAppChecks']}).injectEndpoints({
  endpoints:builder=>({
    getToolApps:builder.query<Page<ToolApp>,ListQuery>({
      query:params=>({url:BASE,params}),providesTags:[listTag],
    }),
    getToolAppsFilters:builder.query<AppFilters,void>({
      query:()=>BASE+'/filters',providesTags:[listTag],
    }),
    getToolAppsSummary:builder.query<Summary,void>({
      query:()=>BASE+'/summary',providesTags:[listTag],
    }),
    getToolApp:builder.query<ToolApp,string>({
      query:appPath,providesTags:(_result,_error,id)=>[appTag(id)],
    }),
    createToolApp:builder.mutation<ToolApp,AppInput>({
      query:body=>({url:BASE,method:'POST',body}),invalidatesTags:(_r,e)=>e?[]:[listTag],
    }),
    updateToolApp:builder.mutation<ToolApp,{id:string;input:AppInput}>({
      query:({id,input})=>({url:appPath(id),method:'PUT',body:input}),invalidatesTags:(_r,e,{id})=>e?[]:tags(id),
    }),
    pinToolApp:builder.mutation<ToolApp,{id:string;pinned:boolean;revision:number}>({
      query:({id,...body})=>({url:appPath(id)+'/pin',method:'PATCH',body}),invalidatesTags:(_r,e,{id})=>e?[]:tags(id),
    }),
    deleteToolApp:builder.mutation<void,{id:string;revision:number}>({
      query:({id,revision})=>({url:appPath(id),method:'DELETE',params:{revision}}),invalidatesTags:(_r,e,{id})=>e?[]:tags(id),
    }),
    getToolAppHistory:builder.query<History,{id:string;hours:number;page:number;size:number}>({
      query:({id,...params})=>({url:appPath(id)+'/checks',params}),providesTags:(_r,_e,{id})=>[historyTag(id)],
    }),
    checkToolApp:builder.mutation<{message:string},string>({
      query:id=>({url:appPath(id)+'/check',method:'POST'}),invalidatesTags:(_r,e,id)=>e?[]:tags(id),
    }),
  }),
});
export const {
  useGetToolAppsQuery,useGetToolAppsSummaryQuery,useGetToolAppsFiltersQuery,useGetToolAppQuery,useCreateToolAppMutation,
  useUpdateToolAppMutation,usePinToolAppMutation,useDeleteToolAppMutation,useGetToolAppHistoryQuery,useCheckToolAppMutation,
}=toolsAppsApi;

export function errorMessage(error:unknown):string {
  if(error&&typeof error==='object'&&'data' in error&&error.data&&typeof error.data==='object'&&'message' in error.data)
    return String(error.data.message);
  if(error instanceof Error)return error.message;
  if(error&&typeof error==='object'&&'status' in error)return 'Request failed ('+String(error.status)+').';
  return 'Unable to complete the request.';
}
