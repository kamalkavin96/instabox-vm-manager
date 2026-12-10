import {
    AIVEN_BASE_PATH,
    type AivenServiceSlug,
} from "./aiven.constants";


type ResourceId = string | number;


function encodeSegment(value: ResourceId): string {
    return encodeURIComponent(String(value));
}


// Static application paths

export const AIVEN_PATHS = {

    ROOT: AIVEN_BASE_PATH,

    OVERVIEW: `${AIVEN_BASE_PATH}/overview`,

    CREDENTIALS: `${AIVEN_BASE_PATH}/credentials`,

    ACCOUNTS: `${AIVEN_BASE_PATH}/accounts`,

    ORGANIZATIONS: `${AIVEN_BASE_PATH}/organizations`,

    PROJECTS: `${AIVEN_BASE_PATH}/projects`,

    SERVICES: `${AIVEN_BASE_PATH}/services`,

    POSTGRESQL: `${AIVEN_BASE_PATH}/services/postgresql`,

    KAFKA: `${AIVEN_BASE_PATH}/services/kafka`,

    OPENSEARCH: `${AIVEN_BASE_PATH}/services/opensearch`,

    VALKEY: `${AIVEN_BASE_PATH}/services/valkey`,

    SETTINGS: `${AIVEN_BASE_PATH}/settings`,

} as const;


// Dynamic route patterns

export const AIVEN_ROUTE_PATTERNS = {

    CREDENTIAL_DETAILS:
        `${AIVEN_PATHS.CREDENTIALS}/:credentialId`,

    ACCOUNT_DETAILS:
        `${AIVEN_PATHS.ACCOUNTS}/:accountId`,

    ORGANIZATION_DETAILS:
        `${AIVEN_PATHS.ORGANIZATIONS}/:organizationId`,

    PROJECT_DETAILS:
        `${AIVEN_PATHS.PROJECTS}/:projectName`,

    SERVICE_DETAILS:
        `${AIVEN_PATHS.SERVICES}/:serviceId`,

    PROJECT_SERVICE_DETAILS:
        `${AIVEN_PATHS.PROJECTS}/:projectName/services/:serviceName`,

} as const;


// Dynamic path builders

export const aivenPaths = {

    credentialDetails(credentialId: ResourceId): string {

        return `${AIVEN_PATHS.CREDENTIALS}/${encodeSegment(credentialId)}`;
    },

    accountDetails(accountId: ResourceId): string {

        return `${AIVEN_PATHS.ACCOUNTS}/${encodeSegment(accountId)}`;
    },

    organizationDetails(organizationId: ResourceId): string {

        return `${AIVEN_PATHS.ORGANIZATIONS}/${encodeSegment(organizationId)}`;
    },

    projectDetails(projectName: string): string {

        return `${AIVEN_PATHS.PROJECTS}/${encodeSegment(projectName)}`;
    },

    serviceDetails(serviceId: ResourceId): string {

        return `${AIVEN_PATHS.SERVICES}/${encodeSegment(serviceId)}`;
    },

    projectServiceDetails(
        projectName: string,
        serviceName: string,
    ): string {

        return `${AIVEN_PATHS.PROJECTS}/${encodeSegment(projectName)}`
            + `/services/${encodeSegment(serviceName)}`;
    },

    serviceType(slug: AivenServiceSlug): string {

        return `${AIVEN_PATHS.SERVICES}/${slug}`;
    },

} as const;