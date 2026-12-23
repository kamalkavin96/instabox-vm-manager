import { useMemo } from 'react';
import SshAccess from '../workspace/SshAccess';
import DockerExplorer from './components/DockerExplorer';
import { OracleDockerScopeProvider } from './services/scope';
export default function OracleDockerTab({tenancyId,instanceId,instanceName}:{tenancyId:string;instanceId:string;instanceName:string}){
  const scope=useMemo(()=>({tenancyId,instanceId,instanceName}),[tenancyId,instanceId,instanceName]);
  return <SshAccess tenancyId={tenancyId} instanceId={instanceId} compact><OracleDockerScopeProvider scope={scope}><DockerExplorer key={tenancyId+':'+instanceId}/></OracleDockerScopeProvider></SshAccess>;
}
