import {
    Star,
    Database,
    Activity,
    Loader2,
    Plus,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
    CardContent,
} from "@/components/ui/card";

import AtlasConnectionTypeBadge
    from "./AtlasConnectionTypeBadge";

import AtlasAuthTypeBadge
    from "../../common/components/AtlasAuthTypeBadge";

import AtlasConnectionStatusBadge
    from "../../common/components/AtlasConnectionStatusBadge";

import {
    formatAtlasDateTime,
} from "../../common/utils/atlasFormat.utils";

import type {
    AtlasConnectionResponse,
} from "../types/atlasConnection.types";

interface Props {
    connection?: AtlasConnectionResponse | null;
    totalConnections: number;
    isLoading?: boolean;
    isTesting?: boolean;
    disabled?: boolean;
    onTest: () => void;
    onAdd: () => void;
}

export default function AtlasDefaultConnectionCard({
    connection,
    totalConnections,
    isLoading = false,
    isTesting = false,
    disabled = false,
    onTest,
    onAdd,
}: Props) {

    return (
        <Card>

            <CardHeader>

                <CardTitle className="flex items-center gap-2">

                    <Star className="size-5 fill-amber-400 text-amber-500" />

                    Default Connection

                </CardTitle>

                <CardDescription>

                    Preferred saved connection for cluster-level
                    database operations.

                </CardDescription>

            </CardHeader>

            <CardContent>

                {isLoading ? (

                    <div className="space-y-3">

                        <Skeleton className="h-6 w-48" />

                        <Skeleton className="h-5 w-full" />

                        <Skeleton className="h-9 w-36" />

                    </div>

                ) : !connection ? (

                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-dashed p-5">

                        <div className="flex items-center gap-3">

                            <Database className="size-8 text-muted-foreground" />

                            <div>

                                <p className="font-medium">

                                    No default connection

                                </p>

                                <p className="text-sm text-muted-foreground">

                                    {totalConnections > 0
                                        ? "Select Set as Default from a saved connection's action menu."
                                        : "Add a connection profile to get started."}

                                </p>

                            </div>

                        </div>

                        {totalConnections === 0 && (

                            <Button
                                variant="outline"
                                disabled={disabled}
                                onClick={onAdd}
                            >

                                <Plus className="mr-2 size-4" />

                                Add Connection

                            </Button>

                        )}

                    </div>

                ) : (

                    <div className="flex flex-wrap items-center justify-between gap-5">

                        <div className="min-w-0 space-y-3">

                            <h3 className="break-words text-lg font-semibold">

                                {connection.connectionName}

                            </h3>

                            <div className="flex flex-wrap items-center gap-2">

                                <AtlasConnectionTypeBadge
                                    connectionType={
                                        connection.connectionType
                                    }
                                />

                                <AtlasAuthTypeBadge
                                    authType={connection.authType}
                                />

                                <AtlasConnectionStatusBadge
                                    status={
                                        isTesting
                                            ? "TESTING"
                                            : connection.connectionStatus
                                    }
                                />

                            </div>

                            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">

                                <span>

                                    Database: {
                                        connection.databaseName
                                        || "Not specified"
                                    }

                                </span>

                                <span>

                                    Last tested: {
                                        formatAtlasDateTime(
                                            connection.lastTestedAt,
                                        )
                                    }

                                </span>

                            </div>

                        </div>

                        <Button
                            variant="outline"
                            disabled={
                                disabled
                                || isTesting
                                || connection.connectionStatus === "TESTING"
                            }
                            onClick={onTest}
                        >

                            {isTesting ? (

                                <Loader2 className="mr-2 size-4 animate-spin" />

                            ) : (

                                <Activity className="mr-2 size-4" />

                            )}

                            Test Default Connection

                        </Button>

                    </div>

                )}

            </CardContent>

        </Card>
    );
}
