const ROOT = "/aiven";

export const AIVEN_PATHS = {

    ROOT,
    ACCOUNTS: `${ROOT}/accounts`,
    ORGANIZATIONS: `${ROOT}/organizations`,
    PROJECTS: `${ROOT}/projects`,
    SERVICES: `${ROOT}/services`,

} as const;


export const AIVEN_ROUTE_PATTERNS = {

    ACCOUNT_DETAILS: `${AIVEN_PATHS.ACCOUNTS}/:userId`,
    ORGANIZATION_DETAILS: `${AIVEN_PATHS.ORGANIZATIONS}/:organizationId`,
    PROJECT_DETAILS: `${AIVEN_PATHS.PROJECTS}/:projectId`,
    SERVICE_DETAILS: `${AIVEN_PATHS.SERVICES}/:projectId/:serviceName`,


} as const;


export const aivenPaths = {

    accountDetails: (userId: string) =>
        `${AIVEN_PATHS.ACCOUNTS}/${encodeURIComponent(userId)}`,

    organizationDetails: (organizationId: string) =>
        `${AIVEN_PATHS.ORGANIZATIONS}/${encodeURIComponent(organizationId)}`,

    projectDetails: (projectId: string) =>
        `${AIVEN_PATHS.PROJECTS}/${encodeURIComponent(projectId)}`,

    serviceDetails: (projectId: string, serviceName: string) =>
        `${AIVEN_PATHS.SERVICES}/${encodeURIComponent(projectId)}/${encodeURIComponent(serviceName)}`,

} as const;