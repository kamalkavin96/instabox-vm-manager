import { Copy, Code2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import {
    useGetOracleTenancyDetailsQuery,
} from "../api/oracleTenancyApi";

import {
    copyToClipboard,
    getErrorMessage,
} from "../utils/tenancy.utils";

export default function TenancyJsonPanel({
    tenancyId,
}: {
    tenancyId: string;
}) {

    const {
        currentData,
        isLoading,
        error,
        refetch,
    } = useGetOracleTenancyDetailsQuery(tenancyId, {
        skip: !tenancyId,
    });

    if (isLoading) {
        return <Skeleton className="h-64 w-full" />;
    }

    if (error) {

        return (
            <div className="space-y-3 rounded-lg border p-5">

                <p className="text-sm text-destructive">
                    {getErrorMessage(error)}
                </p>

                <Button
                    variant="outline"
                    onClick={() => void refetch()}
                >
                    Retry
                </Button>

            </div>
        );
    }

    const json = JSON.stringify(
        currentData ?? {},
        null,
        2,
    );

    return (
        <div className="overflow-hidden rounded-lg border">

            <div className="flex items-center justify-between border-b bg-muted/40 p-3">

                <div className="flex items-center gap-2 text-sm font-medium">
                    <Code2 className="size-4" />
                    Tenancy Metadata
                </div>

                <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                        void copyToClipboard(json, "jsonb")
                    }
                >
                    <Copy className="size-4" />
                    Copy JSON
                </Button>

            </div>

            <pre className="max-h-[600px] overflow-auto bg-muted/20 p-5 text-xs leading-relaxed">
                {json}
            </pre>

        </div>
    );
}