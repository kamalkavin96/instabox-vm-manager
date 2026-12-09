import { useState } from "react";

import {
    Database,
    Eye,
    EyeOff,
    RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import {
    useGetCloudflareWorkerSettingsQuery,
} from "../api/cloudflareWorkerApi";

import type {
    WorkerBinding,
    WorkerIdentifier,
} from "../types/worker.types";

import { extractArray } from "../utils/worker.utils";

function getBindingValue(binding: WorkerBinding): string {

    switch (binding.type) {

        case "plain_text":
            return binding.text ?? "";

        case "jsonb":
            return JSON.stringify(binding.json ?? null);

        case "secret_text":
        case "secret_key":
            return "Write-only secret";

        case "kv_namespace":
            return binding.namespace_id ?? "—";

        case "r2_bucket":
            return binding.bucket_name ?? "—";

        case "d1":
            return binding.database_id ?? "—";

        case "service":
            return binding.service ?? "—";

        default:
            return "See binding configuration";
    }
}

export function WorkerBindings(args: WorkerIdentifier) {

    const settings = useGetCloudflareWorkerSettingsQuery(args);

    const [visible, setVisible] = useState(false);

    const bindings = extractArray<WorkerBinding>(
        settings.data,
        "bindings"
    );

    return (
        <Card>

            <CardHeader>

                <div className="flex flex-wrap items-center justify-between gap-2">

                    <CardTitle className="flex items-center gap-2">
                        <Database className="size-5" />
                        Variables and Bindings
                    </CardTitle>

                    <div className="flex gap-2">

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setVisible(!visible)}
                        >
                            {visible
                                ? <EyeOff className="size-4" />
                                : <Eye className="size-4" />
                            }

                            {visible ? "Hide Values" : "Show Values"}
                        </Button>

                        <Button
                            variant="outline"
                            size="icon"
                            aria-label="Refresh bindings"
                            onClick={() => settings.refetch()}
                            disabled={settings.isFetching}
                        >
                            <RefreshCw className="size-4" />
                        </Button>

                    </div>

                </div>

            </CardHeader>

            <CardContent>

                {settings.isLoading ? (

                    <p className="py-8 text-center">
                        Loading bindings...
                    </p>

                ) : settings.isError ? (

                    <p className="py-8 text-center text-destructive">
                        Unable to load bindings.
                    </p>

                ) : bindings.length === 0 ? (

                    <p className="py-8 text-center text-muted-foreground">
                        No bindings configured.
                    </p>

                ) : (

                    <Table>

                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Value / Resource</TableHead>
                            </TableRow>
                        </TableHeader>

                        <TableBody>

                            {bindings.map((binding, index) => (

                                <TableRow key={`${binding.name}-${index}`}>

                                    <TableCell className="font-mono">
                                        {binding.name}
                                    </TableCell>

                                    <TableCell>
                                        <Badge variant="secondary">
                                            {binding.type}
                                        </Badge>
                                    </TableCell>

                                    <TableCell className="max-w-md break-all font-mono text-xs">

                                        {!visible &&
                                        ["plain_text", "jsonb"].includes(binding.type)
                                            ? "••••••••••••"
                                            : getBindingValue(binding)
                                        }

                                    </TableCell>

                                </TableRow>

                            ))}

                        </TableBody>

                    </Table>

                )}

                <p className="mt-4 text-xs text-muted-foreground">
                    Binding inspection is read-only. Dedicated binding
                    CRUD will be implemented after the backend supports
                    safe updates without removing existing bindings.
                </p>

            </CardContent>

        </Card>
    );
}