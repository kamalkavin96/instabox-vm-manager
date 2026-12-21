export type Kind = 'WORKSPACE' | 'PROJECT' | 'ENVIRONMENT' | 'SERVICE' | 'POSTGRES' | 'KEY_VALUE' | 'DISK' | 'ENV_GROUP' | 'REGISTRY' | 'BLUEPRINT' | 'WEBHOOK' | 'WORKFLOW';

export interface RenderAccount {
  id: string; name: string; userId: string | null; email: string | null; enabled: boolean;
  createdAt: string; syncedAt: string | null; syncStatus: string;
}
export interface RenderOption {
  id: string; accountId: string; ownerId: string; kind: Kind; remoteId: string;
  projectId: string | null; environmentId: string | null; serviceId: string | null;
  name: string; aliasName?: string | null; type: string; syncStatus: string;
}
export interface RenderResource extends RenderOption {
  status: string; region: string | null; plan: string | null; runtime: string | null; detail: string; related: string; syncedAt: string;
}
export interface ResourceScope {
  accountId?: string; ownerId?: string; projectId?: string; environmentId?: string; serviceId?: string;
}
export interface InventoryParams extends ResourceScope {
  kinds?: string; search?: string; status?: string; region?: string; type?: string; runtime?: string;
  sort?: string; direction?: string; page?: number; size?: number;
}
export interface InventoryPage {
  content: RenderResource[]; totalElements: number; page: number; size: number; counts: Record<string, number>;
}
export interface SyncRun {
  id: string; scope: string; targetId: string | null; status: string; created: number; updated: number; unchanged: number;
  unavailable: number; failed: number; messages: string; startedAt: string; completedAt: string | null;
}
export interface Operation {
  id: string; kind: Kind; group: string; label: string; method: string; docs: string; template: string;
  child: boolean; sensitive: boolean; dangerous: boolean; types: string; queryKeys: string;
}
export interface OperationResult { accepted: boolean; message: string; resourceId: string | null }
export interface Credential { ownerId: string; label: string; updatedAt: string }
export const kinds: Record<Kind, string> = {
  WORKSPACE:'Workspace', PROJECT:'Project', ENVIRONMENT:'Environment', SERVICE:'Compute service', POSTGRES:'PostgreSQL', KEY_VALUE:'Key Value', DISK:'Persistent disk',
  ENV_GROUP:'Environment group', REGISTRY:'Registry credential', BLUEPRINT:'Blueprint', WEBHOOK:'Webhook', WORKFLOW:'Workflow',
};
export const serviceKinds: Kind[] = ['SERVICE','POSTGRES','KEY_VALUE','WORKFLOW'];
export const auxiliaryKinds: Kind[] = ['ENV_GROUP','REGISTRY','BLUEPRINT','WEBHOOK'];
export const routeFor = (r: RenderOption) => '/render/'+(r.kind==='WORKSPACE'?'workspaces':r.kind==='PROJECT'?'projects':r.kind==='ENVIRONMENT'?'environments':'services')+'/'+r.id;
export const displayLabel = (value: string | null | undefined) => value ? value.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase()) : '—';
export const date = (value?: string | null) => value ? new Date(value).toLocaleString() : '—';
export function parseDetail(r: RenderResource): Record<string,unknown> {
  try {const v:unknown=JSON.parse(r.detail);return typeof v==='object'&&v!==null&&!Array.isArray(v)?v as Record<string,unknown>:{};} catch{return {};}
}
