export type SoftwareInventoryCategory = 'manual' | 'installed' | 'local' | 'services';

export interface SoftwareInventoryEntry {
  name: string;
  group: string;
  version: string | null;
  architecture: string | null;
  path: string | null;
  kind: string;
  permissions: string | null;
  owner: string | null;
  sizeBytes: number | null;
  state: string | null;
  preset: string | null;
  activeState?: string | null;
}

export interface SoftwareInventoryResponse {
  category: SoftwareInventoryCategory;
  collectedAt: string;
  items: SoftwareInventoryEntry[];
  truncated: boolean;
  warnings: string[];
}

export type SoftwareAction =
  | 'details' | 'logs' | 'upgrade' | 'reinstall' | 'remove' | 'purge'
  | 'mark-manual' | 'mark-auto' | 'hold' | 'unhold' | 'refresh-index' | 'clean-cache'
  | 'start' | 'stop' | 'restart' | 'reload' | 'enable' | 'disable' | 'mask' | 'unmask'
  | 'reset-failed' | 'rename' | 'delete';

export interface SoftwareActionRequest {
  action: SoftwareAction;
  target: string;
  newName?: string;
  preview: boolean;
  confirmed: boolean;
  confirmation?: string;
  planToken?: string;
}

export interface SoftwareActionResult {
  success: boolean;
  message: string;
  output: string;
  exitCode: number | null;
  truncated: boolean;
  timedOut: boolean;
  preview: boolean;
  planToken: string | null;
}
