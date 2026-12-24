import { baseApi } from '@/store/api/baseApi';
import { collectProvider, collectHubRepositories, createRequestLimiter, type Reader, type Snapshot } from './dashboardModel';
import { providerAdapters } from './providerAdapters';

// Limit aggregate network concurrency across all provider queries, not per provider.
const request=createRequestLimiter(4);

export const dashboardApi=baseApi.enhanceEndpoints({addTagTypes:['DashboardInventory']}).injectEndpoints({
  endpoints: builder=>({
    getDashboardProvider:builder.query<Snapshot,string>({
      async queryFn(id,api,_options,baseQuery){
        const liveHub=id==='huggingface:repositories';
        const adapter=providerAdapters.find(p=>p.id===(liveHub?'huggingface':id));
        if(!adapter)return {error:{status:'CUSTOM_ERROR',error:'Adapter not configured'}};
        const read:Reader=(path,params,signal)=>request(async()=>{
          if(signal.aborted)return {error:'Request cancelled'};
          const response=await baseQuery({url:path,method:'GET',params,timeout:15000});
          if(response.error){
            const status=response.error.status;
            return {error:typeof status==='number'?('HTTP '+status):status==='TIMEOUT_ERROR'?'Request timed out':'Request failed'};
          }
          return {data:response.data};
        });
        const snapshot=await collectProvider(adapter,read,api.signal);
        return {data:liveHub?await collectHubRepositories(snapshot,read,api.signal):snapshot};
      },
      providesTags:(_result,_error,id)=>[{type:'DashboardInventory',id:id==='huggingface:repositories'?'huggingface':id}],
      keepUnusedDataFor:120,
    }),
  }),
});
export const {useGetDashboardProviderQuery}=dashboardApi;
