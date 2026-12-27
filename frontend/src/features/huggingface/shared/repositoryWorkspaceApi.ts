import { csrfHeaders, notifyUnauthorized } from '@/features/auth/api/authTransport';
import { baseApi } from '@/store/api/baseApi';
import { API_BASE_URL } from '@/config/apiConfig';
import { resourcePath, type Resource } from './hubManagementApi';

export type Change = { action: 'put'|'delete'|'copy'|'move'; path: string; content?: string; source?: string };
export type Preview = { type: string; content: string; size: number };
export type Commit = { id: string; title?: string; message?: string; date?: string; authors?: {user?: string}[] };
export type Result = { commitOid?: string; commitUrl?: string; pullRequestUrl?: string };
export type PullRequest={num:number;title:string;status:string;author?:{name?:string};createdAt?:string;diff?:string;changes?:{base?:string};filesWithConflicts?:string[]};
export type PullRequestPage={count:number;start:number;discussions:PullRequest[]};
export type Job = {id: string; state: 'uploading'|'committing'|'succeeded'|'failed'; message: string; result?: Result};
type Revision = Resource & { revision: string };
const url = (r: Resource) => resourcePath(r) + '/workspace';
export const downloadUrl = (r: Revision, path: string) => API_BASE_URL + url(r) + '/download?' + new URLSearchParams({revision:r.revision,path});
export const workspaceApi = baseApi.injectEndpoints({
  endpoints: b => ({
    hfRepoPreview: b.query<Preview, Revision & {path:string}>({
      query: ({revision,path,...r})=>({url:url(r)+'/preview',params:{revision,path},cache:'no-store'}),
      keepUnusedDataFor: 10,
    }),
    hfPullRequests: b.query<PullRequestPage,Resource & {page:number}>({
      query: ({page,...r})=>({url:url(r)+'/pull-requests',params:{page}}),
    }),
    hfPullRequest: b.query<PullRequest,Resource & {number:number}>({
      query: ({number,...r})=>({url:url(r)+'/pull-requests/'+number,cache:'no-store'}),
    }),
    hfPullRequestAction:b.mutation<unknown,Resource & {number:number;action:'merge'|'open'|'closed'|'comment';comment?:string}>({
      query:({number,action,comment,...r})=>({url:url(r)+'/pull-requests/'+number,method:'POST',body:{action,comment}}),
    }),
    hfRepoLogs: b.query<{text:string},Resource & {type:'build'|'run'}>({
      query: ({type,...r})=>({url:url(r)+'/logs',params:{type},cache:'no-store'}),
      keepUnusedDataFor: 0,
    }),
    hfRepoHistory: b.query<Commit[],Revision>({
      query: ({revision,...r})=>({url:url(r)+'/history',params:{revision}}),
      keepUnusedDataFor: 15,
    }),
    hfRepoCommit: b.mutation<Result,Revision & {parentCommit:string;message:string;description:string;changes:Change[];pullRequest:boolean}>({
      query: ({revision,parentCommit,message,description,changes,pullRequest,...r})=>({url:url(r)+'/commit',method:'POST',body:{revision,parentCommit,message,description,changes,pullRequest}}),
    }),
    hfRepoTag: b.mutation<unknown,Revision & {tag:string;remove:boolean}>({
      query: ({revision,tag,remove,...r})=>({url:url(r)+(remove?'/tags/delete':'/tags'),method:'POST',body:{revision,tag}}),
    }),
    hfRepoUploadStatus: b.query<Job,Resource & {jobId:string}>({
      query: ({jobId,...r})=>({url:url(r)+'/uploads/'+encodeURIComponent(jobId),cache:'no-store'}),
    }),
  }),
});
export const {useLazyHfRepoPreviewQuery,useHfPullRequestsQuery,useHfPullRequestQuery,useHfPullRequestActionMutation,useHfRepoLogsQuery,useHfRepoHistoryQuery,useHfRepoCommitMutation,useHfRepoTagMutation,useLazyHfRepoUploadStatusQuery}=workspaceApi;

export function uploadRepositoryFile(r: Revision, path:string, parentCommit:string, message:string, file:File, onProgress:(percent:number)=>void) {
  const xhr = new XMLHttpRequest();
  const promise = new Promise<Job>((resolve,reject)=>{
    const params = new URLSearchParams({revision:r.revision,path,parentCommit,message,size:String(file.size)});
    xhr.open('POST', API_BASE_URL + url(r) + '/upload?' + params);
    xhr.withCredentials = true;
    Object.entries(csrfHeaders('POST')).forEach(([key,value]) => xhr.setRequestHeader(key,value));
    xhr.setRequestHeader('Content-Type','application/octet-stream');
    xhr.responseType='json';
    xhr.upload.onprogress = e=>{if(e.lengthComputable)onProgress(Math.round(e.loaded/e.total*100));};
    xhr.onload = ()=>{
      notifyUnauthorized(xhr.status);
      if(xhr.status>=200&&xhr.status<300&&xhr.response?.id)resolve(xhr.response as Job);
      else reject(new Error(xhr.response?.message || xhr.response?.detail || 'Upload failed (HTTP '+xhr.status+')'));
    };
    xhr.onerror=()=>reject(new Error('Upload connection lost. Check the repository before retrying.'));
    xhr.onabort=()=>reject(new Error('Upload cancelled.'));
    xhr.send(file);
  });
  return {promise,cancel:()=>xhr.abort()};
}
