import {
    Database,
    Loader2,
    TriangleAlert,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import type {
    AtlasDeleteImpact,
} from "../types/atlasDelete.types";

import {
    getAtlasDeleteRows,
    getAtlasDeleteTotal,
} from "../utils/atlasDelete.utils";

import {
    formatAtlasNumber,
} from "../utils/atlasFormat.utils";

interface Props {

    impact: AtlasDeleteImpact | null;

    isLoading?: boolean;

    isError?: boolean;

    actual?: boolean;

    disabled?: boolean;

    onRetry?: (() => void) | undefined;
}

export default function AtlasDeleteImpactSummary({
    impact,
    isLoading = false,
    isError = false,
    actual = false,
    disabled = false,
    onRetry,
}: Props) {

    return (
        <section className="space-y-3">

            <h3 className="flex items-center gap-2 text-sm font-semibold">

                <Database className="size-4" />

                {actual
                    ? "Deleted Local Records"
                    : "Estimated Deletion Impact"}

            </h3>

            {isLoading ? (

                <div
                    className="flex items-center justify-center gap-2 rounded-lg border p-6 text-sm text-muted-foreground"
                    role="status"
                >

                    <Loader2 className="size-4 animate-spin" />

                    Calculating affected resources...

                </div>

            ) : isError || !impact ? (

                <div className="space-y-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-4">

                    <div className="flex items-start gap-2">

                        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-500" />

                        <p className="text-sm">

                            {actual
                                ? "Actual deletion counts were not available."
                                : "Unable to determine the deletion impact. Refresh the resource summary before continuing."}

                        </p>

                    </div>

                    {onRetry && (

                        <Button
                            size="sm"
                            variant="outline"
                            disabled={disabled}
                            onClick={onRetry}
                        >

                            Retry

                        </Button>

                    )}

                </div>

            ) : (

                <div className="overflow-hidden rounded-lg border">

                    {getAtlasDeleteRows(impact).map(row => (

                        <div
                            key={row.label}
                            className="flex items-center justify-between gap-4 border-b px-4 py-3 text-sm"
                        >

                            <span className="text-muted-foreground">

                                {row.label}

                            </span>

                            <span className="font-medium tabular-nums">

                                {formatAtlasNumber(row.count)}

                            </span>

                        </div>

                    ))}

                    <div className="flex items-center justify-between bg-muted/50 px-4 py-3 font-semibold">

                        <span>Total Records</span>

                        <span className="tabular-nums">

                            {formatAtlasNumber(
                                getAtlasDeleteTotal(impact),
                            )}

                        </span>

                    </div>

                </div>

            )}

            {!actual && impact && !isError && (

                <p className="text-xs text-muted-foreground">

                    These counts are estimates based on the latest
                    local resource summary. Actual deletion counts
                    may differ if resources change before deletion.

                </p>

            )}

        </section>
    );
}
