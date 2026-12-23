import { request } from '../../workspace/api';
import { dockerPath } from './scope';
import type { OracleDockerScope } from './scope';
import type { DockerContainer, DockerFleet, DockerImage, DockerNetwork, DockerVolume, DockerContainerPort } from '../types/docker.types';
import { formatDockerPorts } from '../utils/docker.utils';
type Row=Record<string,unknown>;
const object=(x:unknown):Row=>x!==null&&typeof x==='object'&&!Array.isArray(x)?x as Row:{};
const rows=(x:unknown):Row[]=>Array.isArray(x)?x.map(object):[];
const string=(x:unknown)=>typeof x==='string'?x:undefined;
const num=(x:unknown)=>typeof x==='number'&&Number.isFinite(x)?x:undefined;
const yes=(x:unknown)=>typeof x==='boolean'?x:undefined;
const strings=(x:unknown):string[]=>Array.isArray(x)?x.filter((v):v is string=>typeof v==='string'):[];
const full=(x:unknown)=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)?x:undefined;
export function normalizeOracleDocker(data:unknown,scope:OracleDockerScope):DockerFleet{
  const root=object(data);
  if(!['containers','images','networks','volumes'].every(k=>Array.isArray(root[k])))throw new Error('Incomplete Docker inventory');
  const common={machineId:scope.instanceId,machineName:scope.instanceName,syncedAt:string(root.sampledAt)};
  const containers:DockerContainer[]=rows(root.containers).flatMap(r=>{
    const id=full(r.Id);if(!id)return [];
    const ports:DockerContainerPort[]=rows(r.Ports).map(p=>({...common,containerId:id,ipAddress:string(p.IP),privatePort:num(p.PrivatePort),publicPort:num(p.PublicPort),portType:string(p.Type)}));
    const status=string(r.Status);
    const healthStatus=status?.match(/\((healthy|unhealthy|health: starting)\)/i)?.[1]?.replace('health: ','');
    return [{...common,containerId:id,containerName:strings(r.Names)[0]?.replace(/^\//,''),image:string(r.Image),imageId:string(r.ImageID),createdEpochSeconds:num(r.Created),state:string(r.State),status,healthStatus,ports:formatDockerPorts(ports),portMappings:ports,mounts:[],networks:[],imageDescription:null}];
  });
  const images:DockerImage[]=rows(root.images).flatMap(r=>{
    const id=string(r.Id);if(!id||!/^sha256:[a-f0-9]{64}$/.test(id))return [];
    const tags=strings(r.RepoTags);
    return (tags.length?tags:['<none>:<none>']).map(ref=>{const colon=ref.lastIndexOf(':');const split=colon>ref.lastIndexOf('/');return {...common,imageId:id,repository:split?ref.slice(0,colon):ref,tag:split?ref.slice(colon+1):'<none>',repoDigest:strings(r.RepoDigests)[0],sizeBytes:num(r.Size),createdEpochSeconds:num(r.Created)};});
  });
  const volumes:DockerVolume[]=rows(root.volumes).flatMap(r=>{const name=string(r.Name);return name?[{...common,volumeName:name,name,driver:string(r.Driver),scope:string(r.Scope),mountpoint:string(r.Mountpoint),createdAtRaw:string(r.CreatedAt)}]:[];});
  const networks:DockerNetwork[]=rows(root.networks).flatMap(r=>{const id=full(r.Id);return id?[{...common,networkId:id,networkName:string(r.Name),driver:string(r.Driver),scope:string(r.Scope),internalNetwork:yes(r.Internal),attachable:yes(r.Attachable),ingress:yes(r.Ingress),enableIpv6:yes(r.EnableIPv6),subnet:rows(object(r.IPAM).Config).map(c=>string(c.Subnet)).filter(Boolean).join(', ')}]:[];});
  return {containers,images,volumes,networks,ports:containers.flatMap(c=>c.portMappings)};
}
export async function fetchOracleDocker(scope:OracleDockerScope,signal?:AbortSignal){
  return normalizeOracleDocker(await request(dockerPath(scope),{signal}),scope);
}
