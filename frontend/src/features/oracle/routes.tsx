import type {
    RouteObject,
} from "react-router-dom";

import {
    oracleTenancyRoutes,
} from "./tenancies";

import {
    oracleCompartmentRoutes,
} from "./compartments";

import { oracleInstanceRoutes } from "./instances";
import { oracleHeatWaveRoutes } from "./heatwave";
import { oracleStorageRoutes } from "./storage";
import { oracleObjectStorageRoutes } from "./object-storage";

export const oracleRoutes: RouteObject[] = [

    ...oracleTenancyRoutes,
    ...oracleCompartmentRoutes,
    ...oracleInstanceRoutes,
    ...oracleHeatWaveRoutes,
    ...oracleStorageRoutes,
    ...oracleObjectStorageRoutes,

    // Upcoming modules


    // ...oracleComputeInstanceRoutes,
    // ...oracleShapeRoutes,
    // ...oracleHeatWaveRoutes,

];