import { lazy } from "react";

const HuggingFaceBucketsPage = lazy(
    () => import("./pages/HuggingFaceBucketsPage")
);

const HuggingFaceBucketDetailsPage = lazy(
    () => import("./pages/HuggingFaceBucketDetailsPage")
);

export const huggingFaceBucketRoutes = [

    {
        path: "/huggingface/buckets",
        element: <HuggingFaceBucketsPage />,
    },

    {
        path: "/huggingface/buckets/:accountId/:owner/:bucketName",
        element: <HuggingFaceBucketDetailsPage />,
    },

];