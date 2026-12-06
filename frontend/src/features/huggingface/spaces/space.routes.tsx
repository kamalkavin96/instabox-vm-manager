import { lazy } from "react";

const HuggingFaceSpacesPage = lazy(
    () => import("./pages/HuggingFaceSpacesPage")
);

const HuggingFaceSpaceDetailsPage = lazy(
    () => import("./pages/HuggingFaceSpaceDetailsPage")
);

export const huggingFaceSpaceRoutes = [
    {
        path: "/huggingface/spaces",
        element: <HuggingFaceSpacesPage />,
    },
    {
        path: "/huggingface/spaces/:accountId/:owner/:spaceName",
        element: <HuggingFaceSpaceDetailsPage />,
    },
];