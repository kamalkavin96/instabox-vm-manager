import {
    lazy,
    Suspense,
} from "react";

import {
    Navigate,
    useParams,
    type RouteObject,
} from "react-router-dom";

import { Skeleton } from "@/components/ui/skeleton";

const CloudflareDnsRecordsPage = lazy(
    () => import("./pages/CloudflareDnsRecordsPage")
);

function PageLoading() {

    return (

        <div className="space-y-4">

            <Skeleton className="h-16" />

            <Skeleton className="h-28" />

            <Skeleton className="h-64" />

        </div>

    );
}

function DnsZoneRedirect() {

    const {
        accountId = "",
        zoneId = "",
    } = useParams();

    const query = new URLSearchParams({

        accountId,

        zoneId,

    });

    return (

        <Navigate
            replace
            to={`/cloudflare/dns-records?${query.toString()}`}
        />

    );
}

export const cloudflareDnsRecordRoutes: RouteObject[] = [

    {
        path: "/cloudflare/dns-records",

        element: (

            <Suspense fallback={<PageLoading />}>

                <CloudflareDnsRecordsPage />

            </Suspense>

        ),

    },

    {
        path: "/cloudflare/dns-records/:accountId/:zoneId",

        element: <DnsZoneRedirect />,

    },

];