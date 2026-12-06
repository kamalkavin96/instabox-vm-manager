import { lazy } from "react";

const HuggingFaceAccountsPage = lazy(
    () => import("./pages/HuggingFaceAccountsPage")
);

const HuggingFaceAccountDetailsPage = lazy(
    () => import("./pages/HuggingFaceAccountDetailsPage")
);

export const huggingFaceAccountRoutes = [
    {
        path: "/huggingface/accounts",
        element: <HuggingFaceAccountsPage />,
    },
    {
        path: "/huggingface/accounts/:accountId",
        element: <HuggingFaceAccountDetailsPage />,
    },
];