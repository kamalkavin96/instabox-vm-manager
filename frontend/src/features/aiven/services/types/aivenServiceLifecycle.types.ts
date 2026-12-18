import type { AivenServiceIdentity } from './aivenService.types';

export type AivenPowerAction = 'power-on' | 'power-off';

export interface AivenServicePowerStatusArgs extends AivenServiceIdentity {
  userId: string;
}

export interface AivenServicePowerRequest extends AivenServicePowerStatusArgs {
  confirmDataLoss?: boolean;
}

export interface AivenServicePowerResponse {
  organizationId: string;
  projectId: string;
  serviceName: string;
  state: string;
  requestedPowered: boolean | null;
  commandSubmitted: boolean;
  completed: boolean;
  localStateUpdated: boolean;
  terminationProtection: boolean | null;
  observedAt: string;
  message: string;
}

export function isPowerTargetReached(
  state: string | null | undefined,
  action: AivenPowerAction
): boolean {
  const normalized = state?.trim().toUpperCase();
  return normalized === (action === 'power-on' ? 'RUNNING' : 'POWEROFF');
}

export function isStablePowerState(state: string | null | undefined): boolean {
  const normalized = state?.trim().toUpperCase();
  return normalized === 'RUNNING' || normalized === 'POWEROFF';
}
