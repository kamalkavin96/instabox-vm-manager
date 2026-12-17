import { lazy } from "react";

import {
    Navigate,
    type RouteObject,
} from "react-router-dom";

import {
    AIVEN_PATHS,
    AIVEN_ROUTE_PATTERNS,
} from "./constants/aiven.paths";
import MonitoringPage from "./monitoring/pages/MonitoringPage";


// ACCOUNTS

const AccountsPage = lazy(
    () => import("./accounts/pages/AccountsPage"),
);

const AccountDetailsPage = lazy(
    () => import("./accounts/pages/AccountDetailsPage"),
);


// ORGANIZATIONS

const OrganizationsPage = lazy(
    () => import("./organizations/pages/OrganizationsPage"),
);

const OrganizationDetailsPage = lazy(
    () => import("./organizations/pages/OrganizationDetailsPage"),
);


// PROJECTS

const ProjectsPage = lazy(
    () => import("./projects/pages/ProjectsPage"),
);

const ProjectDetailsPage = lazy(
    () => import("./projects/pages/ProjectDetailsPage"),
);


// SERVICES

const ServicesPage = lazy(
    () => import("./services/pages/ServicesPage"),
);

const ServiceDetailsPage = lazy(
    () => import("./services/pages/ServiceDetailsPage"),
);


// ROUTES

export const aivenRoutes: RouteObject[] = [

    {
        path: AIVEN_PATHS.ROOT,
        element: <Navigate to={AIVEN_PATHS.ACCOUNTS} replace />,
    },

    // ACCOUNTS

    {
        path: AIVEN_PATHS.ACCOUNTS,
        element: <AccountsPage />,
    },

    {
        path: AIVEN_ROUTE_PATTERNS.ACCOUNT_DETAILS,
        element: <AccountDetailsPage />,
    },

    // ORGANIZATIONS

    {
        path: AIVEN_PATHS.ORGANIZATIONS,
        element: <OrganizationsPage />,
    },

    {
        path: AIVEN_ROUTE_PATTERNS.ORGANIZATION_DETAILS,
        element: <OrganizationDetailsPage />,
    },

    // PROJECTS

    {
        path: AIVEN_PATHS.PROJECTS,
        element: <ProjectsPage />,
    },

    {
        path: AIVEN_ROUTE_PATTERNS.PROJECT_DETAILS,
        element: <ProjectDetailsPage />,
    },

    // SERVICES

    {
        path: AIVEN_PATHS.SERVICES,
        element: <ServicesPage />,
    },

    {
        path: AIVEN_ROUTE_PATTERNS.SERVICE_DETAILS,
        element: <ServiceDetailsPage />,
    },
    {
        path: "/aiven/monitoring",
        element: <MonitoringPage />,
    }

];