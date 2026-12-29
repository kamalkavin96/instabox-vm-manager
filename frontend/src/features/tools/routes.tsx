import { lazy } from 'react';
import { Navigate, type RouteObject } from 'react-router-dom';

const Apps = lazy(() => import('./apps/pages/MyAppsPage'));
const UsefulApps = lazy(() => import('./useful/pages/UsefulAppsPage'));
const AppDetails = lazy(() => import('./apps/pages/MyAppDetailsPage'));
const JobManager = lazy(() => import('./job-manager/pages/JobManagerPage'));
const ProviderJobs = lazy(() => import('./job-manager/pages/ProviderJobsPage'));
const JobDetail = lazy(() => import('./job-manager/pages/JobDetailPage'));

export const toolsRoutes: RouteObject[] = [
  { path: 'tools', element: <Navigate to="/tools/apps" replace /> },
  { path: 'tools/apps', element: <Apps /> },
  { path: 'tools/apps/:appId', element: <AppDetails /> },
  { path: 'tools/useful-apps', element: <UsefulApps /> },
  { path: 'tools/job-manager', element: <JobManager /> },
  { path: 'tools/job-manager/:providerId', element: <ProviderJobs /> },
  { path: 'tools/job-manager/:providerId/:jobKey', element: <JobDetail /> },
];
