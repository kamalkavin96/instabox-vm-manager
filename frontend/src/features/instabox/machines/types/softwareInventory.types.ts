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
}

export interface SoftwareInventoryResponse {
  category: SoftwareInventoryCategory;
  collectedAt: string;
  items: SoftwareInventoryEntry[];
  truncated: boolean;
  warnings: string[];
}
