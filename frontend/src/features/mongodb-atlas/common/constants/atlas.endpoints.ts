import {
    ATLAS_API_BASE_PATH,
} from "./atlas.constants";

const BASE = ATLAS_API_BASE_PATH;

const id = (value: string) => encodeURIComponent(value);

export const ATLAS_ENDPOINTS = {

    ACCOUNTS: {

        LIST: `${BASE}/accounts`,

        CREATE: `${BASE}/accounts`,

        SUMMARY: `${BASE}/accounts/summary`,

        SYNC_ALL: `${BASE}/accounts/sync`,

        DETAILS: (accountId: string) =>
            `${BASE}/accounts/${id(accountId)}`,

        ACCOUNT_SUMMARY: (accountId: string) =>
            `${BASE}/accounts/${id(accountId)}/summary`,

        CREDENTIALS: (accountId: string) =>
            `${BASE}/accounts/${id(accountId)}/credentials`,

        VALIDATE: (accountId: string) =>
            `${BASE}/accounts/${id(accountId)}/validate`,

        SYNC: (accountId: string) =>
            `${BASE}/accounts/${id(accountId)}/sync`,

    },

    ORGANIZATIONS: {

        LIST: `${BASE}/organizations`,

        SUMMARY: `${BASE}/organizations/summary`,

        SYNC_ALL: `${BASE}/organizations/sync`,

        DETAILS: (organizationId: string) =>
            `${BASE}/organizations/${id(organizationId)}`,

        ORGANIZATION_SUMMARY: (organizationId: string) =>
            `${BASE}/organizations/${id(organizationId)}/summary`,

        SYNC: (organizationId: string) =>
            `${BASE}/organizations/${id(organizationId)}/sync`,

    },

    PROJECTS: {

        LIST: `${BASE}/projects`,

        SUMMARY: `${BASE}/projects/summary`,

        SYNC_ALL: `${BASE}/projects/sync`,

        DETAILS: (projectId: string) =>
            `${BASE}/projects/${id(projectId)}`,

        PROJECT_SUMMARY: (projectId: string) =>
            `${BASE}/projects/${id(projectId)}/summary`,

        SYNC: (projectId: string) =>
            `${BASE}/projects/${id(projectId)}/sync`,

    },

    CLUSTERS: {

        LIST: `${BASE}/clusters`,

        SUMMARY: `${BASE}/clusters/summary`,

        SYNC_ALL: `${BASE}/clusters/sync`,

        DETAILS: (clusterId: string) =>
            `${BASE}/clusters/${id(clusterId)}`,

        CLUSTER_SUMMARY: (clusterId: string) =>
            `${BASE}/clusters/${id(clusterId)}/summary`,

        SYNC: (clusterId: string) =>
            `${BASE}/clusters/${id(clusterId)}/sync`,

    },

    CONNECTIONS: {

        LIST: (clusterId: string) =>
            `${BASE}/clusters/${id(clusterId)}/connections`,

        CREATE: (clusterId: string) =>
            `${BASE}/clusters/${id(clusterId)}/connections`,

        DETAILS: (connectionId: string) =>
            `${BASE}/connections/${id(connectionId)}`,

        SET_DEFAULT: (connectionId: string) =>
            `${BASE}/connections/${id(connectionId)}/default`,

        TEST: (connectionId: string) =>
            `${BASE}/connections/${id(connectionId)}/test`,

        TEST_DEFAULT: (clusterId: string) =>
            `${BASE}/clusters/${id(clusterId)}/connections/test`,

    },

} as const;