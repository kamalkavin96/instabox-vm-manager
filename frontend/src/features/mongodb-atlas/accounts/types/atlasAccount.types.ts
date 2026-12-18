import type {
  AtlasAccountStatus,
  AtlasAuthType,
  AtlasSyncStatus,
} from '../../common/types/atlas.enums';

import type {
  AtlasPageParams,
  AtlasPageResponse,
  AtlasSynchronizedEntity,
  AtlasTimestamp,
  AtlasUUID,
} from '../../common/types/atlas.common.types';

import type { AtlasAccountSyncResult } from '../../common/types/atlas.sync.types';

// ==================================================
// ACCOUNT RESPONSE
// ==================================================

export interface AtlasAccountResponse extends AtlasSynchronizedEntity {
  accountName: string;

  description: string | null;

  authType: AtlasAuthType;

  publicKey: string | null;

  clientId: string | null;

  privateKeyConfigured: boolean;

  clientSecretConfigured: boolean;

  enabled: boolean;

  status: AtlasAccountStatus;

  lastValidatedAt: AtlasTimestamp | null;
}

// ==================================================
// API KEY CREDENTIALS
// ==================================================

export interface AtlasApiKeyCredentials {
  authType: 'API_KEY';

  publicKey: string;

  privateKey: string;

  clientId?: never;

  clientSecret?: never;
}

// ==================================================
// SERVICE ACCOUNT CREDENTIALS
// ==================================================

export interface AtlasServiceAccountCredentials {
  authType: 'SERVICE_ACCOUNT';

  clientId: string;

  clientSecret: string;

  publicKey?: never;

  privateKey?: never;
}

// ==================================================
// ACCOUNT CREDENTIALS
// ==================================================

export type AtlasAccountCredentials =
  AtlasApiKeyCredentials | AtlasServiceAccountCredentials;

// ==================================================
// CREATE ACCOUNT REQUEST
// ==================================================

export type AtlasCreateAccountRequest = {
  accountName: string;

  description?: string | null;
} & AtlasAccountCredentials;

// ==================================================
// CREATE ACCOUNT RESPONSE
// ==================================================

export interface AtlasCreateAccountResponse {
  success: boolean;

  message: string;

  account: AtlasAccountResponse;

  synchronization: AtlasAccountSyncResult;
}

// ==================================================
// UPDATE ACCOUNT REQUEST
// ==================================================

export interface AtlasUpdateAccountRequest {
  accountName?: string;

  description?: string | null;

  enabled?: boolean;
}

// ==================================================
// UPDATE CREDENTIALS REQUEST
// ==================================================

export type AtlasUpdateCredentialsRequest = AtlasAccountCredentials;

// ==================================================
// VALIDATION RESPONSE
// ==================================================

export interface AtlasAccountValidationResponse {
  accountId: AtlasUUID;

  valid: boolean;

  status: AtlasAccountStatus;

  message: string;

  checkedAt: AtlasTimestamp;

  lastValidatedAt: AtlasTimestamp | null;
}

// ==================================================
// ACCOUNT LIST PARAMETERS
// ==================================================

export interface AtlasAccountListParams extends AtlasPageParams {
  authType?: AtlasAuthType;

  status?: AtlasAccountStatus;

  syncStatus?: AtlasSyncStatus;

  enabled?: boolean;
}

// ==================================================
// ACCOUNT PAGE RESPONSE
// ==================================================

export type AtlasAccountPageResponse = AtlasPageResponse<AtlasAccountResponse>;

// ==================================================
// ACCOUNT SUMMARY
// ==================================================

export interface AtlasAccountSummaryResponse {
  accountId: AtlasUUID | null;

  totalAccounts: number;

  enabledAccounts: number;

  disabledAccounts: number;

  activeAccounts: number;

  invalidCredentialAccounts: number;

  accessDeniedAccounts: number;

  apiKeyAccounts: number;

  serviceAccounts: number;

  syncingAccounts: number;

  totalOrganizations: number;

  totalProjects: number;

  totalClusters: number;

  freeClusters: number;

  flexClusters: number;

  dedicatedClusters: number;

  unknownClusters: number;

  totalConnections: number;
}

// ==================================================
// UPDATE ACCOUNT MUTATION ARGUMENT
// ==================================================

export interface AtlasUpdateAccountArgs {
  accountId: AtlasUUID;

  request: AtlasUpdateAccountRequest;
}

// ==================================================
// UPDATE CREDENTIALS MUTATION ARGUMENT
// ==================================================

export interface AtlasUpdateCredentialsArgs {
  accountId: AtlasUUID;

  request: AtlasUpdateCredentialsRequest;
}

// ==================================================
// ACCOUNT FILTER TYPES
// ==================================================

export type AtlasAuthTypeFilter =
  'ALL' | AtlasAuthType;

export type AtlasAccountStatusFilter =
  'ALL' | AtlasAccountStatus;

export type AtlasSyncStatusFilter =
  'ALL' | AtlasSyncStatus;

export type AtlasEnabledFilter =
  'ALL' | 'ENABLED' | 'DISABLED';