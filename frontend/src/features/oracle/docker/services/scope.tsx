import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import { vmPath } from '../../workspace/api';
export interface OracleDockerScope { tenancyId:string; instanceId:string; instanceName:string }
const Scope=createContext<OracleDockerScope|null>(null);
export function OracleDockerScopeProvider({scope,children}:{scope:OracleDockerScope;children:ReactNode}){
  return <Scope.Provider value={scope}>{children}</Scope.Provider>;
}
export function useOracleDockerScope(){
  const scope=useContext(Scope);if(!scope)throw new Error('Oracle Docker scope is missing');return scope;
}
export const dockerPath=(scope:Pick<OracleDockerScope,'tenancyId'|'instanceId'>)=>vmPath(scope.tenancyId,scope.instanceId)+'/docker';
