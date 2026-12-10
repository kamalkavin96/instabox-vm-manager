type ResourceId = string | number;


function encodeSegment(
    value: ResourceId
): string {

    return encodeURIComponent(String(value));
}


// Common API root

const ROOT = "aiven";


// Global resource paths

const CREDENTIALS = `${ROOT}/credentials`;

const ACCOUNTS = `${ROOT}/accounts`;

const ORGANIZATIONS = `${ROOT}/organizations`;

const PROJECTS = `${ROOT}/projects`;

const SERVICES = `${ROOT}/services`;


// Common scoped path builders

function credentialPath(
    credentialId: ResourceId
): string {

    return `${CREDENTIALS}/${encodeSegment(credentialId)}`;
}


function accountPath(
    credentialId: ResourceId,
    accountId: ResourceId,
): string {

    return `${credentialPath(credentialId)}`
        + `/accounts/${encodeSegment(accountId)}`;
}


function organizationPath(
    credentialId: ResourceId,
    organizationId: ResourceId,
): string {

    return `${credentialPath(credentialId)}`
        + `/organizations/${encodeSegment(organizationId)}`;
}


function servicePath(
    credentialId: ResourceId,
    serviceId: ResourceId,
): string {

    return `${credentialPath(credentialId)}`
        + `/services/${encodeSegment(serviceId)}`;
}


// Public API path definitions

export const aivenApiPaths = {

    ROOT,


    // Credential Management

    credentials: {

        list: CREDENTIALS,

        create: CREDENTIALS,

        details(credentialId: ResourceId): string {

            return credentialPath(credentialId);
        },

        validate(credentialId: ResourceId): string {

            return `${credentialPath(credentialId)}/validate`;
        },

    },


    // Account Management

    accounts: {

        list: ACCOUNTS,

        byCredential(
            credentialId: ResourceId
        ): string {

            return `${credentialPath(credentialId)}/accounts`;
        },

        details(
            credentialId: ResourceId,
            accountId: ResourceId,
        ): string {

            return accountPath(
                credentialId,
                accountId,
            );
        },

        sync(
            credentialId: ResourceId
        ): string {

            return `${credentialPath(credentialId)}/accounts/sync`;
        },

        access(
            accountId: ResourceId
        ): string {

            return `${ACCOUNTS}/${encodeSegment(accountId)}/access`;
        },

    },


    // Organization Management

    organizations: {

        list: ORGANIZATIONS,

        byCredential(
            credentialId: ResourceId
        ): string {

            return `${credentialPath(credentialId)}/organizations`;
        },

        details(
            credentialId: ResourceId,
            organizationId: ResourceId,
        ): string {

            return organizationPath(
                credentialId,
                organizationId,
            );
        },

        sync(
            credentialId: ResourceId
        ): string {

            return `${credentialPath(credentialId)}/organizations/sync`;
        },

        access(
            organizationId: ResourceId
        ): string {

            return `${ORGANIZATIONS}`
                + `/${encodeSegment(organizationId)}/access`;
        },

    },


    // Project Management

    projects: {

        list: PROJECTS,

        byOrganization(
            organizationId: ResourceId
        ): string {

            return `${ORGANIZATIONS}`
                + `/${encodeSegment(organizationId)}/projects`;
        },

        details(
            organizationId: ResourceId,
            projectId: ResourceId,
        ): string {

            return `${ORGANIZATIONS}`
                + `/${encodeSegment(organizationId)}`
                + `/projects/${encodeSegment(projectId)}`;
        },

        organizationScope(
            credentialId: ResourceId,
            organizationId: ResourceId,
        ): string {

            return `${organizationPath(
                credentialId,
                organizationId,
            )}/projects`;
        },

    },


    // Common Service Management

    services: {

        list: SERVICES,

        details(
            serviceId: ResourceId
        ): string {

            return `${SERVICES}/${encodeSegment(serviceId)}`;
        },

        byCredential(
            credentialId: ResourceId
        ): string {

            return `${credentialPath(credentialId)}/services`;
        },

        byOrganization(
            organizationId: ResourceId
        ): string {

            return `${ORGANIZATIONS}`
                + `/${encodeSegment(organizationId)}/services`;
        },

        access(
            serviceId: ResourceId
        ): string {

            return `${SERVICES}/${encodeSegment(serviceId)}/access`;
        },

        credentialScope(
            credentialId: ResourceId,
            serviceId: ResourceId,
        ): string {

            return servicePath(
                credentialId,
                serviceId,
            );
        },

    },


    // PostgreSQL Management

    postgresql: {

        serviceScope(
            credentialId: ResourceId,
            serviceId: ResourceId,
        ): string {

            return `${servicePath(
                credentialId,
                serviceId,
            )}/postgresql`;
        },

    },


    // Kafka Management

    kafka: {

        serviceScope(
            credentialId: ResourceId,
            serviceId: ResourceId,
        ): string {

            return `${servicePath(
                credentialId,
                serviceId,
            )}/kafka`;
        },

    },

} as const;