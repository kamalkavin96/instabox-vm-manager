import { request } from '../../workspace/api';
import { dockerPath } from './scope';
import type { OracleDockerScope } from './scope';
import type { DockerManagementRequest, DockerManagementResult } from '../types/docker.types';
export async function readDockerManagement(scope:OracleDockerScope,{machineId,kind,action,body}:DockerManagementRequest,signal?:AbortSignal):Promise<DockerManagementResult>{
  if(machineId!==scope.instanceId)throw new Error('Docker target does not match the selected Oracle instance.');
  const result=await request<DockerManagementResult>(dockerPath(scope)+`/management/${kind}/${action}`,{method:'POST',body:JSON.stringify(body),signal});
  if(!result || typeof result!=='object'||!('data' in result))throw new Error('Invalid Docker response');
  return result;
}
