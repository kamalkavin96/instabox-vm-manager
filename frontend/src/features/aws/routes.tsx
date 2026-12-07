import type { RouteObject } from "react-router-dom";

import { awsAccountRoutes } from "./accounts";

import { awsDynamoDbRoutes } from "./dynamodb";

export const awsRoutes: RouteObject[] = [

    ...awsAccountRoutes,

    ...awsDynamoDbRoutes,

];