export type AppStatus = 'UP' | 'DOWN' | 'DEGRADED' | 'PENDING' | 'BLOCKED' | 'DISABLED';
export type ProbeStatus = 'UP' | 'DOWN' | 'DEGRADED';

export interface AppInput {
  name: string;
  url: string;
  description: string;
  providerId: string;
  hostingAccount: string;
  hostingResource: string;
  region: string;
  environment: string;
  category: string;
  tags: string[];
  pinned: boolean;
  docsUrl: string;
  repositoryUrl: string;
  monitoringUrl: string;
  healthUrl: string;
  monitorEnabled: boolean;
  checkIntervalSeconds: number;
  revision?: number;
  logoAction?: 'KEEP'|'SET'|'REMOVE';
  logoPngBase64?: string;
}
export interface ToolApp extends Omit<AppInput,'docsUrl'|'repositoryUrl'|'monitoringUrl'|'healthUrl'|'revision'|'logoAction'|'logoPngBase64'> {
  id: string;
  logoVersion?: string | null;
  docsUrl: string | null;
  repositoryUrl: string | null;
  monitoringUrl: string | null;
  healthUrl: string | null;
  revision: number;
  status: AppStatus;
  probeRunning: boolean;
  probeAllowed: boolean;
  stale: boolean;
  lastStatus: ProbeStatus | null;
  lastHttpStatus: number | null;
  lastLatencyMs: number | null;
  lastCheckMessage: string | null;
  lastCheckedAt: string | null;
  nextCheckAt: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface Page<T> { content: T[]; totalElements: number; page: number; size: number; totalPages: number }
export type CatalogSearchField='all'|'name'|'url'|'description'|'tag'|'category'|'account'|'resource'|'environment'|'region';
export type CatalogSearchMatch='contains'|'exact';
export type CatalogFavorite='pinned'|'unpinned';
export interface CatalogSearchQuery { searchField?:CatalogSearchField; searchMatch?:CatalogSearchMatch; favorite?:CatalogFavorite; hasDescription?:boolean; hasLogo?:boolean }
export interface ListQuery extends CatalogSearchQuery { search?: string; account?:string; resource?:string; monitor?:boolean; category?: string; tag?: string; environment?: string; region?: string; provider?: string; pinned?: boolean; status?: AppStatus; sort?: 'name'|'updated'; page?: number; size?: number }
export interface AppFilterOption { value:string; label:string; count?:number }
export interface AppFilters { tags:AppFilterOption[]; categories:AppFilterOption[]; providers:AppFilterOption[]; environments:AppFilterOption[]; regions:AppFilterOption[]; accounts:AppFilterOption[]; resources:AppFilterOption[]; withDescription:number; withLogo:number }
export interface Summary { total:number; pinned:number; monitored:number; up:number; down:number; degraded:number; pending:number; blocked:number; disabled:number }
export interface Check { id:string; checkedAt:string; status:ProbeStatus; httpStatus:number|null; latencyMs:number; message:string }
export interface History { checks:Page<Check>; since:string; samples:number; up:number; down:number; degraded:number; checkSuccessPct:number|null; averageLatencyMs:number|null; maxLatencyMs:number|null }
