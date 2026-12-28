export type DockerResourceType =
  'containers' | 'images' | 'volumes' | 'networks';

export type DockerStateFilter =
  'ALL' | 'running' | 'stopped' | 'paused' | 'restarting';

// Common machine information

export interface DockerMachineResource {
  id?: number;
  machineId?: string | null;
  machineName?: string | null;
  syncedAt?: string | null;
}

// Container port mapping

export interface DockerContainerPort extends DockerMachineResource {
  containerId?: string;
  ipAddress?: string;
  privatePort?: number | null;
  publicPort?: number | null;
  portType?: string;
}

// Container mount

export interface DockerContainerMount extends DockerMachineResource {
  containerId?: string;
  mountType?: string;
  sourcePath?: string;
  destinationPath?: string;
  mountMode?: string;
  readWrite?: boolean;
  propagation?: string;
}

// Container network attachment

export interface DockerContainerNetwork extends DockerMachineResource {
  containerId?: string;
  networkName?: string;
  networkId?: string;
  endpointId?: string;
  gateway?: string;
  ipAddress?: string;
  ipPrefixLen?: number;
  macAddress?: string;
  ipv6Gateway?: string;
  globalIpv6Address?: string;
  globalIpv6PrefixLen?: number;
  gwPriority?: number;
}

// Container image description

export interface DockerImageDescription extends DockerMachineResource {
  containerId?: string;
  imageId?: string;
  mediaType?: string;
  digest?: string;
  sizeBytes?: number;

  architecture?: string;
  os?: string;
  bashbrewArch?: string;

  baseDigest?: string;
  baseName?: string;

  ociCreated?: string;
  ociRevision?: string;
  ociSource?: string;
  ociUrl?: string;
  ociVersion?: string;
}

// Actual container object returned by backend

export interface DockerContainerDetails extends DockerMachineResource {
  containerId?: string;
  containerName?: string;

  image?: string;
  imageId?: string;

  command?: string;
  createdEpochSeconds?: number;

  state?: string;
  status?: string;

  networkMode?: string;

  healthStatus?: string;
  healthFailingStreak?: number;
}

// Nested container response

export interface DockerContainerEntry {
  container: DockerContainerDetails;

  ports?: DockerContainerPort[];
  mounts?: DockerContainerMount[];
  networks?: DockerContainerNetwork[];

  imageDescription?: DockerImageDescription | null;
}

export type DockerContainerResponse = DockerContainerEntry;

// Normalized container used by UI components

export interface DockerContainer extends DockerContainerDetails {
  name?: string;

  // Formatted port mapping for table display
  ports: string;

  // Original backend data for detailed views
  portMappings: DockerContainerPort[];
  mounts: DockerContainerMount[];
  networks: DockerContainerNetwork[];

  imageDescription: DockerImageDescription | null;
}

// Docker image

export interface DockerImage extends DockerMachineResource {
  imageId?: string;

  repository?: string;
  tag?: string;
  repoDigest?: string;

  sizeBytes?: number;

  createdEpochSeconds?: number;
}

// Docker volume

export interface DockerVolume extends DockerMachineResource {
  volumeName?: string;
  name?: string;

  driver?: string;
  scope?: string;
  mountpoint?: string;

  createdAtRaw?: string;
}

// Docker network

export interface DockerNetwork extends DockerMachineResource {
  networkId?: string;
  networkName?: string;
  name?: string;

  driver?: string;
  scope?: string;

  internalNetwork?: boolean;
  attachable?: boolean;
  ingress?: boolean;
  enableIpv6?: boolean;

  subnet?: string;
}

// Actual backend response

export interface DockerFleetResponse {
  containers?: DockerContainerEntry[];
  images?: DockerImage[];
  volumes?: DockerVolume[];
  networks?: DockerNetwork[];
  ports?: DockerContainerPort[];
}

// Normalized RTK Query response

export interface DockerFleet {
  containers: DockerContainer[];
  images: DockerImage[];
  volumes: DockerVolume[];
  networks: DockerNetwork[];
  ports: DockerContainerPort[];
}

// Filter types

export interface DockerMachineOption {
  value: string;
  label: string;
}

export interface DockerFiltersState {
  searchQuery: string;
  selectedMachine: string;
  stateFilter: DockerStateFilter;
}

export type DockerResource =
  DockerContainer | DockerImage | DockerVolume | DockerNetwork;

export type DockerSyncState =
  'UNKNOWN' | 'SYNCING' | 'SYNCED' | 'OFFLINE' | 'BUSY' | 'FAILED' | 'NOT_FOUND';

export interface DockerSyncStatus {
  state: DockerSyncState;

  lastSuccess: string | null;

  lastAttempt: string | null;
}

export interface DockerMachineSyncResult {
  machineId: string;

  status: DockerSyncStatus;
}

export interface DockerFleetSyncResult {
  total: number;

  synced: number;

  offline: number;

  failed: number;

  other: number;

  machines: DockerMachineSyncResult[];
}

export type DockerSyncResponse = DockerSyncStatus | DockerFleetSyncResult;

export type DockerContainerAction =
  'start' | 'stop' | 'restart' | 'pause' | 'unpause' | 'kill';

export interface DockerContainerActionRequest {
  machineId: string;

  containerId: string;

  action: DockerContainerAction;
}

export type DockerManagementKind = DockerResourceType | 'engine';
export type DockerManagementAction =
  | 'inspect' | 'workspace' | 'files' | 'logs' | 'terminal' | 'stats' | 'top' | 'overview' | 'usage'
  | 'start' | 'stop' | 'restart' | 'pause' | 'unpause' | 'kill'
  | 'rename' | 'update' | 'delete' | 'tag' | 'untag'
  | 'connect' | 'disconnect' | 'create' | 'pull';

export interface DockerManagementTarget {
  kind: DockerManagementKind;
  action: DockerManagementAction;
  machineId?: string;
  machineName?: string | null;
  resourceId?: string;
  initialPath?: string;
  label?: string;
  name?: string;
  repository?: string;
  tag?: string;
}

export interface DockerManagementBody {
  resourceId?: string;
  name?: string;
  image?: string;
  repository?: string;
  tag?: string;
  containerId?: string;
  restartPolicy?: string;
  memoryMiB?: number;
  cpuMillicores?: number;
  hostPort?: number;
  containerPort?: number;
  network?: string;
  volume?: string;
  mountPath?: string;
  internal?: boolean;
  confirmed?: boolean;
}

export interface DockerManagementRequest {
  machineId: string;
  kind: DockerManagementKind;
  action: DockerManagementAction;
  body: DockerManagementBody;
}

export interface DockerManagementResult {
  message: string;
  data: unknown;
  syncStatus?: DockerSyncStatus | null;
}
