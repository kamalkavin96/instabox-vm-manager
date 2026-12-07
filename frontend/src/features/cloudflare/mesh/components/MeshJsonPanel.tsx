import { Copy, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";

import { Skeleton } from "@/components/ui/skeleton";

import {
    copyToClipboard,
} from "../../accounts/utils/account.utils";

interface Props {

    title: string;

    data: unknown;

    loading: boolean;

    error: boolean;

    onRefresh: () => void;
}

export function MeshJsonPanel({

    title,

    data,

    loading,

    error,

    onRefresh,

}: Props) {

    return (

        <div className="space-y-4 rounded-lg border p-4">

            <div className="flex items-center justify-between gap-3">

                <h3 className="font-semibold">{title}</h3>

                <div className="flex gap-2">

                    <Button
                        variant="outline"
                        size="sm"
                        disabled={loading}
                        onClick={onRefresh}
                    >

                        <RefreshCw className="size-4" />

                        Refresh

                    </Button>

                    <Button
                        variant="outline"
                        size="sm"
                        disabled={data == null}
                        onClick={() =>

                            copyToClipboard(

                                JSON.stringify(data, null, 2),

                                title

                            )

                        }
                    >

                        <Copy className="size-4" />

                        Copy

                    </Button>

                </div>

            </div>

            {loading ? (

                <Skeleton className="h-48" />

            ) : error ? (

                <p className="text-sm text-destructive">

                    Unable to retrieve {title.toLowerCase()}.

                </p>

            ) : (

                <pre className="max-h-[500px] overflow-auto rounded-lg bg-muted p-4 text-xs">

                    {JSON.stringify(data, null, 2) ?? "No data"}

                </pre>

            )}

        </div>

    );
}