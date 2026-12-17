import type {
    AtlasDeploymentType,
    AtlasResourceStatus,
    AtlasSyncStatus,
} from "../../common/types/atlas.enums";

import type {
    AtlasUUID,
    AtlasTimestamp,
    AtlasJsonObject,
    AtlasResourceEntity,
    AtlasPageParams,
    AtlasPageResponse,
} from "../../common/types/atlas.common.types";


// ==================================================
// CLUSTER RESPONSE
// ==================================================

export interface AtlasClusterResponse
    extends AtlasResourceEntity {

    accountId: AtlasUUID;

    organizationId: AtlasUUID;

    projectId: AtlasUUID;

    clusterId: string | null;

    clusterName: string;

    clusterType: string | null;

    deploymentType: AtlasDeploymentType;

    providerName: string | null;

    regionName: string | null;

    instanceSize: string | null;

    mongoDbVersion: string | null;

    mongoDbMajorVersion: string | null;

    stateName: string | null;

    paused: boolean | null;

    terminationProtectionEnabled: boolean | null;

    backupEnabled: boolean | null;

    pitEnabled: boolean | null;

    diskSizeGb: number | null;

    standardConnectionString: string | null;

    srvConnectionString: string | null;

    replicationSpecs: AtlasJsonObject[] | null;

    autoScaling: AtlasJsonObject | null;

    metadata: AtlasJsonObject | null;

    atlasCreatedAt: AtlasTimestamp | null;
}


// ==================================================
// CLUSTER LIST PARAMETERS
// ==================================================

export interface AtlasClusterListParams
    extends AtlasPageParams {

    accountId?: AtlasUUID;

    organizationId?: AtlasUUID;

    projectId?: AtlasUUID;

    deploymentType?: AtlasDeploymentType;

    providerName?: string;

    regionName?: string;

    instanceSize?: string;

    stateName?: string;

    resourceStatus?: AtlasResourceStatus;

    syncStatus?: AtlasSyncStatus;

    paused?: boolean;

    backupEnabled?: boolean;
}


// ==================================================
// CLUSTER SCOPE
// ==================================================

export interface AtlasClusterScope {

    accountId?: AtlasUUID;

    organizationId?: AtlasUUID;

    projectId?: AtlasUUID;
}


// ==================================================
// CLUSTER PAGE RESPONSE
// ==================================================

export type AtlasClusterPageResponse =
    AtlasPageResponse<AtlasClusterResponse>;


// ==================================================
// CLUSTER SUMMARY
// ==================================================

export interface AtlasClusterSummaryResponse {

    accountId: AtlasUUID | null;

    organizationId: AtlasUUID | null;

    projectId: AtlasUUID | null;

    clusterId: AtlasUUID | null;


    // Total

    totalClusters: number;


    // Deployment types

    freeClusters: number;

    flexClusters: number;

    dedicatedClusters: number;

    unknownClusters: number;


    // Cloud providers

    awsClusters: number;

    gcpClusters: number;

    azureClusters: number;

    otherProviderClusters: number;


    // Resource availability

    activeClusters: number;

    unavailableClusters: number;

    unknownResourceClusters: number;


    // Cluster states

    idleClusters: number;

    creatingClusters: number;

    updatingClusters: number;

    deletingClusters: number;


    // Pause status

    pausedClusters: number;

    unpausedClusters: number;

    unknownPausedClusters: number;


    // Backup status

    backupEnabledClusters: number;

    backupDisabledClusters: number;

    unknownBackupClusters: number;


    // Synchronization

    pendingClusters: number;

    syncingClusters: number;

    syncedClusters: number;

    partiallySyncedClusters: number;

    failedClusters: number;


    // Connection profiles

    totalConnections: number;
}