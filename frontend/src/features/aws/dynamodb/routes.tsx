import type { RouteObject } from "react-router-dom";

import AwsDynamoDbTablesPage from "./pages/AwsDynamoDbTablesPage";

import AwsDynamoDbTableDetailsPage from "./pages/AwsDynamoDbTableDetailsPage";

export const awsDynamoDbRoutes: RouteObject[] = [

    {
        path: "/aws/dynamodb",
        element: <AwsDynamoDbTablesPage />,
    },

    {
        path: "/aws/dynamodb/:accountId/:region/:tableName",
        element: <AwsDynamoDbTableDetailsPage />,
    },
];