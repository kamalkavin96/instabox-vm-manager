import { useEffect, useRef, useState } from "react";

import {

    CheckCircle2,
    Loader2,
    AlertTriangle,
    RefreshCw,

} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {

    useGetCloudflareDomainRegistrationStatusQuery,

    useGetCloudflareDomainUpdateStatusQuery,

} from "../api/cloudflareDomainApi";

import type {

    DomainIdentifier,
    DomainWorkflow,

} from "../types/domain.types";

interface Props {

    params: DomainIdentifier;

    operation: "registration" | "update";

    initialWorkflow?: DomainWorkflow;

    onSucceeded?: () => void;
}

export function DomainWorkflowPanel({

    params,

    operation,

    initialWorkflow,

    onSucceeded,

}: Props) {

    const [polling, setPolling] = useState(

        !initialWorkflow?.completed

        && initialWorkflow?.state !== "action_required"

        && initialWorkflow?.state !== "failed"

        && initialWorkflow?.state !== "succeeded"

    );

    const notified = useRef(false);

    const registrationQuery =
        useGetCloudflareDomainRegistrationStatusQuery(

            params,

            {

                skip: operation !== "registration",

                pollingInterval: polling ? 5000 : 0,

                refetchOnMountOrArgChange: true,

            }
        );

    const updateQuery =
        useGetCloudflareDomainUpdateStatusQuery(

            params,

            {

                skip: operation !== "update",

                pollingInterval: polling ? 5000 : 0,

                refetchOnMountOrArgChange: true,

            }
        );

    const query = operation === "registration"
        ? registrationQuery
        : updateQuery;

    const workflow =
        query.currentData ?? initialWorkflow;

    const state = workflow?.state;

    useEffect(() => {

        if (

            workflow?.completed

            || state === "succeeded"

            || state === "failed"

            || state === "action_required"

            || query.isError

        ) {

            setPolling(false);
        }

        if (state === "succeeded" && !notified.current) {

            notified.current = true;

            onSucceeded?.();
        }

    }, [
        workflow?.completed,
        state,
        query.isError,
        onSucceeded,
    ]);

    return (

        <div className="space-y-4 rounded-lg border p-4">

            <div className="flex items-center justify-between">

                <h3 className="font-semibold capitalize">
                    {operation} Status
                </h3>

                <Badge variant="outline">
                    {state ?? "Checking"}
                </Badge>

            </div>

            {state === "succeeded" ? (

                <div className="flex items-center gap-2 text-green-600">

                    <CheckCircle2 className="size-5" />

                    Operation completed successfully.

                </div>

            ) : state === "failed" ? (

                <div className="flex items-center gap-2 text-destructive">

                    <AlertTriangle className="size-5" />

                    {workflow?.error?.message ?? "Operation failed."}

                </div>

            ) : state === "action_required" ? (

                <div className="text-sm text-amber-600">

                    Cloudflare requires additional action.
                    Review the workflow details before continuing.

                </div>

            ) : query.isError ? (

                <p className="text-sm text-destructive">

                    Unable to retrieve workflow status.
                    Do not submit the purchase again.

                </p>

            ) : (

                <div className="flex items-center gap-2 text-sm">

                    <Loader2 className="size-4 animate-spin" />

                    {state === "blocked"
                        ? "Waiting for a third party"
                        : "Waiting for Cloudflare"
                    }

                </div>

            )}

            <pre className="max-h-60 overflow-auto rounded-lg bg-muted p-3 text-xs">

                {JSON.stringify(workflow, null, 2)}

            </pre>

            <Button
                variant="outline"
                size="sm"
                disabled={query.isFetching}
                onClick={() => query.refetch()}
            >

                <RefreshCw className="size-4" />

                Refresh Status

            </Button>

        </div>

    );
}