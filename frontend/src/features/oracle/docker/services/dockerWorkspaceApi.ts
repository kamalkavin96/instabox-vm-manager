import { request, requestResponse, withQuery } from '../../workspace/api';
import { dockerPath } from './scope';
import type { OracleDockerScope } from './scope';
export type DockerFileKind='containers'|'volumes';
export interface DockerFileTarget { tenancyId:string; machineId:string; kind:DockerFileKind; id:string }
export interface DockerFileEntry { name:string; type:'dir'|'file'|'link'|'other'; size:number; modifiedEpochSeconds:number; mode:string }
export interface DockerFileListing { path:string; entries:DockerFileEntry[]; truncated:boolean }
export interface DockerMetric { id:string; name:string; cpuPercent:number|null; memoryPercent:number|null; memory:string; networkIo:string; blockIo:string; pids:string }
export interface DockerMetrics { sampledAt:string; samples:DockerMetric[] }
export async function getDockerMetrics(scope:OracleDockerScope,machine:string,signal?:AbortSignal):Promise<DockerMetrics>{
  if(machine!==scope.instanceId)throw new Error('Invalid instance scope.');
  const data=await request<DockerMetrics>(dockerPath(scope)+'/workspace/stats',{signal});
  if(!data||!Array.isArray(data.samples)||!data.sampledAt)throw new Error('Invalid Docker metrics response.');
  return data;
}
export async function getDockerDetails(scope:OracleDockerScope,machine:string,kind:string,id:string,signal?:AbortSignal):Promise<Record<string,unknown>>{
  if(machine!==scope.instanceId)throw new Error('Invalid instance scope.');
  return request(withQuery(dockerPath(scope)+'/workspace/details',{kind,id}),{signal});
}
function fileUrl(target:DockerFileTarget,sub:string,path?:string,other?:Record<string,string>){
  return withQuery(dockerPath({tenancyId:target.tenancyId,instanceId:target.machineId})+'/workspace/files'+sub,{kind:target.kind,id:target.id,...(path===undefined?{}:{path}),...other});
}
export async function listDockerFiles(target:DockerFileTarget,path:string,signal?:AbortSignal):Promise<DockerFileListing>{return request(fileUrl(target,'',path),{signal});}
export async function readDockerFile(target:DockerFileTarget,path:string,preview=false,signal?:AbortSignal):Promise<ArrayBuffer>{return (await requestResponse(fileUrl(target,'/content',path,{preview:String(preview)}),{signal})).arrayBuffer();}
export async function writeDockerFile(target:DockerFileTarget,path:string,content:Blob,overwrite=false){
  if(content.size>8*1024*1024)throw new Error('Upload limited to 8 MiB.');
  await request(fileUrl(target,'/content',path,{overwrite:String(overwrite)}),{method:'PUT',headers:{'Content-Type':'application/octet-stream'},body:content});
}
export async function operateDockerFile(target:DockerFileTarget,body:{action:'mkdir'|'rename'|'delete';path:string;destination?:string;confirmed?:boolean}){
  await request(fileUrl(target,'/operation'),{method:'POST',body:JSON.stringify(body)});
}
