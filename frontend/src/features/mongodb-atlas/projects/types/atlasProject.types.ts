import type {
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
// PROJECT RESPONSE
// ==================================================

export interface AtlasProjectResponse
    extends AtlasResourceEntity {

    accountId: AtlasUUID;

    organizationId: AtlasUUID;

    projectId: string;

    projectName: string;

    description: string | null;

    atlasCreatedAt: AtlasTimestamp | null;

    metadata: AtlasJsonObject | null;
}


// ==================================================
// PROJECT LIST PARAMETERS
// ==================================================

export interface AtlasProjectListParams
    extends AtlasPageParams {

    accountId?: AtlasUUID;

    organizationId?: AtlasUUID;

    resourceStatus?: AtlasResourceStatus;

    syncStatus?: AtlasSyncStatus;
}


// ==================================================
// PROJECT SCOPE
// ==================================================

export interface AtlasProjectScope {

    accountId?: AtlasUUID;

    organizationId?: AtlasUUID;
}


// ==================================================
// PROJECT PAGE RESPONSE
// ==================================================

export type AtlasProjectPageResponse =
    AtlasPageResponse<AtlasProjectResponse>;


// ==================================================
// PROJECT SUMMARY
// ==================================================

export interface AtlasProjectSummaryResponse {

    accountId: AtlasUUID | null;

    organizationId: AtlasUUID | null;

    projectId: AtlasUUID | null;

    totalProjects: number;

    activeProjects: number;

    unavailableProjects: number;

    unknownProjects: number;

    syncedProjects: number;

    syncingProjects: number;

    partiallySyncedProjects: number;

    failedProjects: number;

    totalClusters: number;

    freeClusters: number;

    flexClusters: number;

    dedicatedClusters: number;

    unknownClusters: number;

    totalConnections: number;
}