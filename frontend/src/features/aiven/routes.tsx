import { lazy } from "react";

import {
    Navigate,
    type RouteObject,
} from "react-router-dom";

import {
    LayoutDashboard,
    Server,
    Settings,
} from "lucide-react";

import AivenPage from "./components/AivenPage";

import {
    AIVEN_PATHS,
    AIVEN_ROUTE_PATTERNS,
} from "./constants/aiven.paths";


// ==================================================
// Credentials
// ==================================================

const CredentialsPage = lazy(
    () => import("./credentials/pages/CredentialsPage"),
);

const CredentialDetailsPage = lazy(
    () => import("./credentials/pages/CredentialDetailsPage"),
);


// ==================================================
// Accounts
// ==================================================

const AccountsPage = lazy(
    () => import("./accounts/pages/AccountsPage"),
);

const AccountDetailsPage = lazy(
    () => import("./accounts/pages/AccountDetailsPage"),
);


// ==================================================
// Organizations
// ==================================================

const OrganizationsPage = lazy(
    () => import("./organizations/pages/OrganizationsPage"),
);

const OrganizationDetailsPage = lazy(
    () => import("./organizations/pages/OrganizationDetailsPage"),
);


// ==================================================
// Projects
// ==================================================

const ProjectsPage = lazy(
    () => import("./projects/pages/ProjectsPage"),
);

const ProjectDetailsPage = lazy(
    () => import("./projects/pages/ProjectDetailsPage"),
);


// ==================================================
// Common Services
// ==================================================

const ServicesPage = lazy(
    () => import("./services/pages/ServicesPage"),
);

const ServiceDetailsPage = lazy(
    () => import("./services/pages/ServiceDetailsPage"),
);


// ==================================================
// PostgreSQL
// ==================================================

const PostgreSqlServicesPage = lazy(
    () => import("./postgresql/pages/PostgreSqlServicesPage"),
);


// ==================================================
// Apache Kafka
// ==================================================

const KafkaServicesPage = lazy(
    () => import("./kafka/pages/KafkaServicesPage"),
);


// ==================================================
// OpenSearch
// ==================================================

const OpenSearchServicesPage = lazy(
    () => import("./opensearch/pages/OpenSearchServicesPage"),
);


// ==================================================
// Valkey
// ==================================================

const ValkeyServicesPage = lazy(
    () => import("./valkey/pages/ValkeyServicesPage"),
);


// ==================================================
// Aiven Routes
// ==================================================

export const aivenRoutes: RouteObject[] = [

    // Root

    {
        path: AIVEN_PATHS.ROOT,
        element: (
            <Navigate
                to={AIVEN_PATHS.OVERVIEW}
                replace
            />
        ),
    },


    // Overview

    {
        path: AIVEN_PATHS.OVERVIEW,
        element: (
            <AivenPage
                title="Overview"
                description="Aiven infrastructure overview"
                icon={LayoutDashboard}
            />
        ),
    },


    // Credentials

    {
        path: AIVEN_PATHS.CREDENTIALS,
        element: <CredentialsPage />,
    },

    {
        path: AIVEN_ROUTE_PATTERNS.CREDENTIAL_DETAILS,
        element: <CredentialDetailsPage />,
    },


    // Accounts

    {
        path: AIVEN_PATHS.ACCOUNTS,
        element: <AccountsPage />,
    },

    {
        path: AIVEN_ROUTE_PATTERNS.ACCOUNT_DETAILS,
        element: <AccountDetailsPage />,
    },


    // Organizations

    {
        path: AIVEN_PATHS.ORGANIZATIONS,
        element: <OrganizationsPage />,
    },

    {
        path: AIVEN_ROUTE_PATTERNS.ORGANIZATION_DETAILS,
        element: <OrganizationDetailsPage />,
    },


    // Projects

    {
        path: AIVEN_PATHS.PROJECTS,
        element: <ProjectsPage />,
    },

    {
        path: "/aiven/organizations/:organizationId/projects/:projectId",
        element: <ProjectDetailsPage />,
    },

    {
        path: AIVEN_ROUTE_PATTERNS.PROJECT_DETAILS,
        element: (
            <Navigate
                to={AIVEN_PATHS.PROJECTS}
                replace
            />
        ),
    },


    // Common Services

    {
        path: AIVEN_PATHS.SERVICES,
        element: <ServicesPage />,
    },

    {
        path: AIVEN_ROUTE_PATTERNS.SERVICE_DETAILS,
        element: <ServiceDetailsPage />,
    },

    {
        path: AIVEN_ROUTE_PATTERNS.PROJECT_SERVICE_DETAILS,
        element: (
            <AivenPage
                title="Project Service Details"
                description="Manage project service information"
                icon={Server}
            />
        ),
    },


    // PostgreSQL

    {
        path: AIVEN_PATHS.POSTGRESQL,
        element: <PostgreSqlServicesPage />,
    },


    // Apache Kafka

    {
        path: AIVEN_PATHS.KAFKA,
        element: <KafkaServicesPage />,
    },


    // OpenSearch

    {
        path: AIVEN_PATHS.OPENSEARCH,
        element: <OpenSearchServicesPage />,
    },


    // Valkey

    {
        path: AIVEN_PATHS.VALKEY,
        element: <ValkeyServicesPage />,
    },


    // Legacy Redirects

    {
        path: "/aiven/postgresql",
        element: (
            <Navigate
                to={AIVEN_PATHS.POSTGRESQL}
                replace
            />
        ),
    },

    {
        path: "/aiven/kafka",
        element: (
            <Navigate
                to={AIVEN_PATHS.KAFKA}
                replace
            />
        ),
    },

    {
        path: "/aiven/opensearch",
        element: (
            <Navigate
                to={AIVEN_PATHS.OPENSEARCH}
                replace
            />
        ),
    },

    {
        path: "/aiven/valkey",
        element: (
            <Navigate
                to={AIVEN_PATHS.VALKEY}
                replace
            />
        ),
    },


    // Settings

    {
        path: AIVEN_PATHS.SETTINGS,
        element: (
            <AivenPage
                title="Settings"
                description="Manage Aiven preferences and settings"
                icon={Settings}
            />
        ),
    },

];