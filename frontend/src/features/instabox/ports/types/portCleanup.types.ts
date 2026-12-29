import type { MachinePort } from './port.types';

export interface PortCleanupRequest {
  machineId: string;
  portId: string;
}
export interface PortCleanupRemoveRequest extends PortCleanupRequest {
  reviewToken: string;
  confirmed: true;
}
export type PortCleanupOutcome = 'CANDIDATE' | 'KEEP' | 'SKIPPED' | 'ERROR' | 'DELETED' | 'UNKNOWN';
export interface PortCleanupResult {
  outcome: PortCleanupOutcome;
  status: number | null;
  message: string;
  reviewToken: string | null;
}
export interface PortCleanupRow {
  key: string;
  port: MachinePort;
  scan: PortCleanupResult | null;
  removal: PortCleanupResult | null;
}
