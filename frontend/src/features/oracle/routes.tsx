import "./oracle-density.css";
import type { RouteObject } from 'react-router-dom';

import { oracleTenancyRoutes } from './tenancies';
import { oracleCompartmentRoutes } from './compartments';
import { oracleInstanceRoutes } from './instances';
import { oracleHeatWaveRoutes } from './heatwave';
import { oracleStorageRoutes } from './storage';
import { oracleObjectStorageRoutes } from './object-storage';
import { oracleMonitoringRoutes } from './monitoring';

export const oracleRoutes: RouteObject[] = [
  ...oracleTenancyRoutes,
  ...oracleCompartmentRoutes,
  ...oracleInstanceRoutes,
  ...oracleHeatWaveRoutes,
  ...oracleStorageRoutes,
  ...oracleObjectStorageRoutes,
  ...oracleMonitoringRoutes,
];
