import {
    Copy,
    RefreshCw,
    AlertCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import { copyToClipboard } from "../utils/worker.utils";

interface WorkerJsonPanelProps {
    title: string;
    data: unknown;
    loading?: boolean;
    error?: boolean;
    onRefresh?: () => void;
}

export function WorkerJsonPanel({
    title,
    data,
    loading = false,
    error = false,
    onRefresh,
}: WorkerJsonPanelProps) {

    const json = JSON.stringify(data ?? null, null, 2);

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between gap-2">

                    <CardTitle>{title}</CardTitle>

                    <div className="flex gap-2">

                        {onRefresh && (
                            <Button
                                variant="outline"
                                size="icon"
                                disabled={loading}
                                onClick={onRefresh}
                                aria-label="Refresh"
                            >
                                <RefreshCw
                                    className={`size-4 ${
                                        loading ? "animate-spin" : ""
                                    }`}
                                />
                            </Button>
                        )}

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={data == null}
                            onClick={() =>
                                copyToClipboard(json, "jsonb")
                            }
                        >
                            <Copy className="size-4" />
                            Copy
                        </Button>

                    </div>
                </div>
            </CardHeader>

            <CardContent>

                {loading ? (
                    <Skeleton className="h-64 w-full" />
                ) : error ? (
                    <div className="flex items-center gap-2
                                    rounded-lg border p-4
                                    text-sm text-destructive">
                        <AlertCircle className="size-4" />
                        Unable to load resource.
                    </div>
                ) : (
                    <pre className="max-h-[600px] overflow-auto
                                    rounded-lg border bg-muted/40
                                    p-4 text-xs leading-relaxed">
                        {json}
                    </pre>
                )}

            </CardContent>
        </Card>
    );
}