import { authFetch } from '@/features/auth/api/authTransport';
import { API_BASE_URL } from '@/config/apiConfig';
import type { HuggingFaceBucketFile } from '../buckets/types/bucket.types';

export interface BucketMount { bucketId:string; mountPath:string; root:string; readOnly:boolean; available:boolean; reason?:string }
export interface FileTarget { scope:'bucket'|'space'; accountId:string; owner:string; name:string; mount?:BucketMount }
export interface FileContent { kind:'text'|'image'|'binary'; content?:string; mime?:string; size:number; mode?:number|null; version:string }
export interface FileOperation { op:'read'|'save'|'create'|'mkdir'|'copy'|'move'|'delete'; path:string; destination?:string; directory?:boolean; version?:string; content?:string }
const base=API_BASE_URL+'/huggingface/file-workspace';
const encode=encodeURIComponent;
export const validKey=(value:string)=>!!value && new TextEncoder().encode(value).length<=4096 &&
  !/[\x00-\x1f\x7f-\x9f]/.test(value) && !value.includes("\\") && value.split('/').every(part=>!!part&&part!=='.'&&part!=='..');
export const parentKey=(value:string)=>value.split('/').slice(0,-1).join('/');
export const joinKey=(parent:string,name:string)=>parent?parent+'/'+name:name;
function endpoint(target:FileTarget, action:string, params:Record<string,string>={}) {
  const q=new URLSearchParams(params);
  if(target.mount) { q.set('mount',target.mount.mountPath); q.set('bucket',target.mount.bucketId); q.set('root',target.mount.root); }
  return base+'/'+[target.scope,target.accountId,target.owner,target.name,action].map(encode).join('/')+'?'+q;
}
async function request<T>(url:string,init?:RequestInit):Promise<T> {
  const response=await authFetch(url,{...init,cache:'no-store'});
  const value=await response.json().catch(()=>null);
  if(!response.ok) throw new Error(value?.message || value?.detail || 'Request failed (HTTP '+response.status+')');
  if(value===null) throw new Error('Invalid response from Cloud Manager');
  return value as T;
}
export const listFiles=(target:FileTarget,prefix:string,signal:AbortSignal)=>
  request<HuggingFaceBucketFile[]>(endpoint(target,'files',{prefix}),{signal});
export const listMounts=(accountId:string,owner:string,name:string,signal:AbortSignal)=>
  request<BucketMount[]>(base+'/spaces/'+[accountId,owner,name].map(encode).join('/')+'/mounts',{signal});
export const fileOperation=<T=Record<string,unknown>>(target:FileTarget,body:FileOperation,signal?:AbortSignal)=>
  request<T>(endpoint(target,'operation'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal});
/** Validate the preview contract before handing the payload to an editor. */
export async function readFile(target:FileTarget,path:string,signal:AbortSignal):Promise<FileContent> {
  const value=await fileOperation<FileContent>(target,{op:'read',path},signal);
  if(!value||!['text','image','binary'].includes(value.kind)||typeof value.version!=='string'||!value.version||
    typeof value.size!=='number'||!Number.isFinite(value.size)||value.size<0)
    throw new Error('Invalid file preview response from Cloud Manager');
  if(value.kind==='text'&&typeof value.content!=='string')
    throw new Error('The API did not return text content. Reload the file.');
  if(value.kind==='image'&&(!value.mime||typeof value.content!=='string'))
    throw new Error('The API did not return a valid image preview.');
  return value;
}
export const uploadFile=(target:FileTarget,path:string,file:File,replace:boolean)=>{
  const form=new FormData(); form.append('file',file);
  return request(endpoint(target,'upload',{path,replace:String(replace)}),{method:'POST',body:form});
};
export async function downloadFile(target:FileTarget,path:string) {
  const result=await request<{url:string}>(endpoint(target,'download',{path}),{method:'POST'});
  const url=new URL(result.url);
  if(url.protocol!=='https:' || url.username || url.password || !(/(^|\.)(hf\.co|huggingface\.co)$/i.test(url.hostname))) throw new Error('Unexpected download URL');
  const anchor=document.createElement('a'); anchor.href=url.href; anchor.download=path.split('/').at(-1)||'file';
  anchor.referrerPolicy='no-referrer'; anchor.rel='noopener noreferrer'; document.body.appendChild(anchor); anchor.click(); anchor.remove();
}
