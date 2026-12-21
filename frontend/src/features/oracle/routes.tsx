import "./oracle-density.css";
import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';

import { oracleTenancyRoutes } from './tenancies';
import { oracleCompartmentRoutes } from './compartments';
import { oracleInstanceRoutes } from './instances';
import { oracleHeatWaveRoutes } from './heatwave';
import { oracleStorageRoutes } from './storage';
import { oracleObjectStorageRoutes } from './object-storage';
import { oracleMonitoringRoutes } from './monitoring';

const BillingPage = lazy(() => import('./billing/BillingPage'));
const SecurityPage = lazy(() => import('./network/SecurityPage'));

export const oracleRoutes: RouteObject[] = [
  ...oracleTenancyRoutes,
  ...oracleCompartmentRoutes,
  ...oracleInstanceRoutes,
  ...oracleHeatWaveRoutes,
  ...oracleStorageRoutes,
  ...oracleObjectStorageRoutes,
  ...oracleMonitoringRoutes,
  { path: "/oracle/billing", element: <BillingPage /> },
  { path: "/oracle/security", element: <SecurityPage /> },
];
