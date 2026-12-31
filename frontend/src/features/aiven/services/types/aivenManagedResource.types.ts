export type ResourceKind = 'databases' | 'topics' | 'indexes' | 'users';

export interface ManagedResource {
  name: string;
  deletable: boolean;
  details: Record<string, string>;
}

export interface ResourceCreateRequest {
  name: string;
  partitions?: number;
  replication?: number;
  retentionHours?: number;
  cleanupPolicy?: string;
}

export interface ResourceDeleteRequest {
  name: string;
  confirmName: string;
}
