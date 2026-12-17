import {
    ATLAS_ROUTE_BASE_PATH,
} from "./atlas.constants";

export const ATLAS_ROUTES = {

    ROOT: ATLAS_ROUTE_BASE_PATH,

    ACCOUNTS:
        `${ATLAS_ROUTE_BASE_PATH}/accounts`,

    ORGANIZATIONS:
        `${ATLAS_ROUTE_BASE_PATH}/organizations`,

    PROJECTS:
        `${ATLAS_ROUTE_BASE_PATH}/projects`,

    CLUSTERS:
        `${ATLAS_ROUTE_BASE_PATH}/clusters`,

    ACCOUNT_DETAILS: (accountId: string) =>
        `${ATLAS_ROUTE_BASE_PATH}/accounts/${encodeURIComponent(accountId)}`,

    ORGANIZATION_DETAILS: (organizationId: string) =>
        `${ATLAS_ROUTE_BASE_PATH}/organizations/${encodeURIComponent(organizationId)}`,

    PROJECT_DETAILS: (projectId: string) =>
        `${ATLAS_ROUTE_BASE_PATH}/projects/${encodeURIComponent(projectId)}`,

    CLUSTER_DETAILS: (clusterId: string) =>
        `${ATLAS_ROUTE_BASE_PATH}/clusters/${encodeURIComponent(clusterId)}`,

} as const;