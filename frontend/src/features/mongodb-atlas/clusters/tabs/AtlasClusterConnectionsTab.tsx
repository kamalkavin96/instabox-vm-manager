import {
    Link2,
    ShieldCheck,
    KeyRound,
} from "lucide-react";

import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
    CardContent,
} from "@/components/ui/card";

import {
    Alert,
    AlertDescription,
} from "@/components/ui/alert";

import { Badge } from "@/components/ui/badge";

import AtlasDetailField from "../../common/components/AtlasDetailField";

import AtlasConnectionsManager
    from "../../connections/components/AtlasConnectionsManager";

import type {
    AtlasClusterResponse,
} from "../types/atlasCluster.types";

interface AtlasClusterConnectionsTabProps {
    cluster: AtlasClusterResponse;
}

function getSafeDestination(
    connectionString?: string | null,
): string | null {

    if (!connectionString) {
        return null;
    }

    const match = connectionString.match(
        /^(mongodb(?:\+srv)?):\/\/([^/?#]+)(?:[/?#]|$)/i,
    );

    if (!match) {
        return null;
    }

    const scheme = match[1];
    const authority = match[2];

    if (!scheme || !authority) {
        return null;
    }

    const hosts = authority.slice(
        authority.lastIndexOf("@") + 1,
    );

    if (
        !hosts
        || !/^[a-zA-Z0-9.,:\-[\]]+$/.test(hosts)
    ) {
        return null;
    }

    return `${scheme}://${hosts}`;
}

function DiscoveredConnection({
    title,
    value,
}: {
    title: string;
    value?: string | null | undefined;
}) {

    const destination = getSafeDestination(value);

    return (
        <div className="min-w-0 space-y-3 rounded-lg border p-4">

            <div className="flex flex-wrap items-center justify-between gap-2">

                <p className="flex items-center gap-2 text-sm font-medium">

                    <Link2 className="size-4 text-muted-foreground" />

                    {title}

                </p>

                <Badge variant="outline">

                    {destination ? "Discovered" : "Unavailable"}

                </Badge>

            </div>

            {destination ? (

                <code className="block break-all rounded-md bg-muted p-3 text-xs">

                    {destination}

                </code>

            ) : (

                <p className="text-sm text-muted-foreground">

                    A valid destination was not reported.

                </p>

            )}

        </div>
    );
}

export default function AtlasClusterConnectionsTab({
    cluster,
}: AtlasClusterConnectionsTabProps) {

    return (
        <div className="min-w-0 space-y-6">

            {/* SECURITY INFORMATION */}

            <Alert>

                <ShieldCheck className="size-4" />

                <AlertDescription>

                    Atlas Administration API credentials and MongoDB
                    database credentials are separate.

                    {" "}Saved database credentials are managed by the
                    backend and must never be returned as plaintext
                    in API responses.

                </AlertDescription>

            </Alert>

            {/* DISCOVERED CONNECTIONS */}

            <Card>

                <CardHeader>

                    <CardTitle>
                        Discovered Connection Endpoints
                    </CardTitle>

                    <CardDescription>

                        Sanitized destinations imported from MongoDB Atlas.

                    </CardDescription>

                </CardHeader>

                <CardContent>

                    <div className="grid gap-4 xl:grid-cols-2">

                        <DiscoveredConnection
                            title="SRV Connection Endpoint"
                            value={cluster.srvConnectionString}
                        />

                        <DiscoveredConnection
                            title="Standard Connection Endpoint"
                            value={cluster.standardConnectionString}
                        />

                    </div>

                </CardContent>

            </Card>

            {/* SAVED CONNECTIONS WORKSPACE */}

            <AtlasConnectionsManager
                clusterId={cluster.id}
                hasDiscoveredSrv={
                    Boolean(cluster.srvConnectionString)
                }
            />

            {/* AUTHENTICATION INFORMATION */}

            <Card>

                <CardHeader>

                    <CardTitle className="flex items-center gap-2">

                        <KeyRound className="size-4" />

                        Database Authentication

                    </CardTitle>

                </CardHeader>

                <CardContent>

                    <dl className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

                        <AtlasDetailField label="Credential Source">

                            Saved Connection Profile

                        </AtlasDetailField>

                        <AtlasDetailField label="Transport Security">

                            TLS required by default

                        </AtlasDetailField>

                        <AtlasDetailField label="Connection Protocol">

                            MongoDB Wire Protocol

                        </AtlasDetailField>

                        <AtlasDetailField label="Network Requirements">

                            Backend network access required

                        </AtlasDetailField>

                    </dl>

                </CardContent>

            </Card>

        </div>
    );
}
