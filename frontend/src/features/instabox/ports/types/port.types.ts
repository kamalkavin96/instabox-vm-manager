export interface MachinePort {
  id?: number;
  portId: string | null;
  portNumber: number | null;
  portName: string | null;
  machineId: string;
  machineName: string | null;
  url: string | null;
  protocol: string | null;
  access: string | null;
  createdAt: string | null;
  expiresAt?: string | null;
}

export interface AddPortRequest {
  machineId: string;
  portNumber: number;
  name: string;
}

export interface DeletePortRequest {
  machineId: string;
  portId: string;
}

export interface RenamePortRequest {
  machineId: string;
  portNumber: number;
  name: string;
  rotateToken: boolean;
}

export type PortSearchField =
  'ALL' | 'portName' | 'portNumber' | 'portId' | 'machine' | 'url';

export type PortSortField =
  | 'portName'
  | 'portNumber'
  | 'machineName'
  | 'url'
  | 'protocol'
  | 'access'
  | 'createdAt';

export type SortDirection = 'asc' | 'desc';

export interface PortSort {
  field: PortSortField;
  direction: SortDirection;
}

export interface PortFiltersState {
  searchQuery: string;
  searchField: PortSearchField;
  machines: string[];
  protocols: string[];
  accesses: string[];
  includePorts: string[];
  excludePorts: string[];
  urlKeyword: string;
}

export interface PortFilterOption {
  value: string;
  label: string;
}

export interface PortFilterOptions {
  machines: PortFilterOption[];
  protocols: PortFilterOption[];
  accesses: PortFilterOption[];
  portNumbers: PortFilterOption[];
}
