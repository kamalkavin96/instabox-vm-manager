import { lazy } from 'react';
import { Navigate, type RouteObject } from 'react-router-dom';

const Apps = lazy(() => import('./apps/pages/MyAppsPage'));
const UsefulApps = lazy(() => import('./useful/pages/UsefulAppsPage'));
const AppDetails = lazy(() => import('./apps/pages/MyAppDetailsPage'));

export const toolsRoutes: RouteObject[] = [
  { path: 'tools', element: <Navigate to="/tools/apps" replace /> },
  { path: 'tools/apps', element: <Apps /> },
  { path: 'tools/apps/:appId', element: <AppDetails /> },
  { path: 'tools/useful-apps', element: <UsefulApps /> },
];
