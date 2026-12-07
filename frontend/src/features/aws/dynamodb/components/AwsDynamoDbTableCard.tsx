import {
    Database,
    KeyRound,
    ShieldCheck,
    MapPin,
    ArrowUpRight,
    Copy,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import type {
    AwsDynamoDbTable,
} from "../types/awsDynamoDb.types";

import AwsDynamoDbStatusBadge from "./AwsDynamoDbStatusBadge";
import SyncAwsDynamoDbButton from "./SyncAwsDynamoDbButton";

import {
    formatBytes,
    formatDate,
    formatNumber,
    getTableRoute,
} from "../utils/dynamoDbUtils";

interface Props {

    table: AwsDynamoDbTable;

    accountName?: string;
}

export default function AwsDynamoDbTableCard({

    table,
    accountName,

}: Props) {

    const navigate = useNavigate();

    const copyArn = async () => {

        if (!table.tableArn) return;

        try {

            await navigator.clipboard.writeText(
                table.tableArn
            );

            toast.success("Table ARN copied");

        } catch {

            toast.error("Unable to copy ARN");
        }
    };

    return (

        <article
            className="
                group flex h-full min-w-0 flex-col
                overflow-hidden rounded-xl
                border border-border bg-card
                shadow-sm transition-all duration-200
                hover:border-primary/30 hover:shadow-md
            "
        >

            {/* HEADER */}

            <div className="flex min-w-0 items-start gap-3 p-4">

                <div
                    className="
                        flex size-10 shrink-0 items-center
                        justify-center rounded-lg
                        border border-violet-500/20
                        bg-violet-500/10 text-violet-600
                    "
                >
                    <Database className="size-5" />
                </div>

                <div className="min-w-0 flex-1">

                    <button
                        type="button"
                        onClick={() =>
                            navigate(getTableRoute(table))
                        }
                        className="
                            block max-w-full truncate
                            text-left text-sm font-semibold
                            hover:text-primary
                        "
                        title={table.tableName}
                    >
                        {table.tableName}
                    </button>

                    <p className="mt-1 truncate text-xs text-muted-foreground">
                        {accountName ?? `Account ${table.accountId}`}
                    </p>

                </div>

                <AwsDynamoDbStatusBadge
                    status={table.tableStatus}
                />

            </div>

            {/* BADGES */}

            <div className="flex flex-wrap gap-1.5 px-4 pb-3">

                <Badge
                    variant="secondary"
                    className="gap-1 text-[10px]"
                >
                    <MapPin className="size-3" />
                    {table.region}
                </Badge>

                <Badge
                    variant="outline"
                    className="text-[10px]"
                >
                    {table.billingMode === "PAY_PER_REQUEST"
                        ? "On-demand"
                        : "Provisioned"}
                </Badge>

                {table.deletionProtectionEnabled && (

                    <Badge
                        variant="outline"
                        className="gap-1 text-[10px] text-emerald-600"
                    >
                        <ShieldCheck className="size-3" />
                        Protected
                    </Badge>

                )}

            </div>

            {/* STATISTICS */}

            <div className="grid grid-cols-2 gap-2 px-4 pb-4">

                <div className="rounded-lg border bg-muted/30 p-3">

                    <p className="text-[11px] text-muted-foreground">
                        Approx. Items
                    </p>

                    <p className="mt-1 text-lg font-semibold tabular-nums">
                        {formatNumber(table.itemCount)}
                    </p>

                </div>

                <div className="rounded-lg border bg-muted/30 p-3">

                    <p className="text-[11px] text-muted-foreground">
                        Storage
                    </p>

                    <p className="mt-1 text-lg font-semibold tabular-nums">
                        {formatBytes(table.tableSizeBytes)}
                    </p>

                </div>

            </div>

            {/* KEY INFORMATION */}

            <div className="min-w-0 flex-1 space-y-3 px-4 pb-4">

                <div className="flex min-w-0 items-center gap-2">

                    <KeyRound className="size-3.5 shrink-0 text-muted-foreground" />

                    <div className="min-w-0 flex-1">

                        <p className="text-[10px] text-muted-foreground">
                            Partition Key
                        </p>

                        <p className="truncate font-mono text-xs">
                            {table.partitionKey}
                            {" "}
                            ({table.partitionKeyType})
                        </p>

                    </div>

                </div>

                <div className="flex min-w-0 items-center gap-2">

                    <KeyRound className="size-3.5 shrink-0 text-muted-foreground" />

                    <div className="min-w-0 flex-1">

                        <p className="text-[10px] text-muted-foreground">
                            Sort Key
                        </p>

                        <p className="truncate font-mono text-xs">
                            {table.sortKey
                                ? `${table.sortKey} (${table.sortKeyType})`
                                : "Not configured"}
                        </p>

                    </div>

                </div>

                <div className="flex min-w-0 items-center gap-2">

                    <p className="min-w-0 flex-1 truncate text-[10px] text-muted-foreground">
                        {table.tableArn ?? "ARN unavailable"}
                    </p>

                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-6 shrink-0"
                        disabled={!table.tableArn}
                        onClick={copyArn}
                        aria-label="Copy table ARN"
                    >
                        <Copy className="size-3" />
                    </Button>

                </div>

            </div>

            {/* FOOTER */}

            <div className="mt-auto space-y-3 border-t bg-muted/20 p-3">

                <p className="text-[10px] text-muted-foreground">
                    Last sync: {formatDate(table.syncedAt)}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2">

                    <SyncAwsDynamoDbButton
                        accountId={table.accountId}
                        region={table.region}
                        tableName={table.tableName}
                    />

                    <Button
                        size="sm"
                        className="gap-1.5"
                        onClick={() =>
                            navigate(getTableRoute(table))
                        }
                    >
                        Manage
                        <ArrowUpRight className="size-3.5" />
                    </Button>

                </div>

            </div>

        </article>
    );
}