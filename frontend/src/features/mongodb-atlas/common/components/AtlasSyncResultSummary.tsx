import {
    CircleCheck,
    CircleX,
    TriangleAlert,
    MinusCircle,
    PlusCircle,
    RefreshCw,
    CircleOff,
} from "lucide-react";

import {
    Alert,
    AlertDescription,
} from "@/components/ui/alert";

import AtlasStatsCard from "./AtlasStatsCard";

import AtlasSyncResultBadge
    from "./AtlasSyncResultBadge";

import {
    formatAtlasDuration,
    formatAtlasDateTime,
} from "../utils/atlasFormat.utils";

import type {
    AtlasSyncReport,
} from "../types/atlasSyncResult.types";

interface Props {

    report: AtlasSyncReport;
}

const OUTCOME_CONFIG = {

    SUCCESS: {

        title: "Synchronization Completed",

        description:
            "Resource synchronization completed successfully.",

        icon: CircleCheck,

        className: "text-emerald-500",

    },

    PARTIAL_SUCCESS: {

        title: "Synchronization Completed with Warnings",

        description:
            "Some resources or accounts require attention.",

        icon: TriangleAlert,

        className: "text-amber-500",

    },

    FAILED: {

        title: "Synchronization Failed",

        description:
            "Synchronization did not complete successfully.",

        icon: CircleX,

        className: "text-destructive",

    },

    NO_CHANGES: {

        title: "No Changes",

        description:
            "No created or updated resources were reported.",

        icon: MinusCircle,

        className: "text-muted-foreground",

    },

};

export default function AtlasSyncResultSummary({
    report,
}: Props) {

    const config = OUTCOME_CONFIG[report.outcome];

    const Icon = config.icon;

    return (
        <div className="space-y-5">

            <div className="space-y-3 rounded-xl border bg-muted/20 p-6 text-center">

                <Icon className={`mx-auto size-12 ${config.className}`} />

                <h3 className="text-lg font-semibold">

                    {config.title}

                </h3>

                <p className="text-sm text-muted-foreground">

                    {config.description}

                </p>

                <AtlasSyncResultBadge
                    outcome={report.outcome}
                />

            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

                <AtlasStatsCard
                    title="Created"
                    value={report.totals.created}
                    icon={PlusCircle}
                    tone="success"
                />

                <AtlasStatsCard
                    title="Updated"
                    value={report.totals.updated}
                    icon={RefreshCw}
                    tone="info"
                />

                <AtlasStatsCard
                    title="Unavailable"
                    value={report.totals.unavailable}
                    icon={CircleOff}
                    tone="warning"
                />

                <AtlasStatsCard
                    title="Failed"
                    value={report.totals.failed}
                    icon={CircleX}
                    tone="danger"
                />

            </div>

            <div className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2">

                <div>

                    <p className="text-xs text-muted-foreground">

                        Request Duration

                    </p>

                    <p className="mt-1 font-medium">

                        {formatAtlasDuration(report.durationMs)}

                    </p>

                </div>

                <div>

                    <p className="text-xs text-muted-foreground">

                        Completed At

                    </p>

                    <p className="mt-1 font-medium">

                        {formatAtlasDateTime(report.completedAt)}

                    </p>

                </div>

            </div>

            {(
                report.failedAccounts > 0
                || report.partialAccounts > 0
            ) && (

                <Alert>

                    <TriangleAlert className="size-4" />

                    <AlertDescription>

                        Failed accounts: {report.failedAccounts}.

                        {" "}Partially synchronized accounts:
                        {" "}{report.partialAccounts}.

                    </AlertDescription>

                </Alert>

            )}

            {report.totals.unavailable > 0 && (

                <Alert>

                    <TriangleAlert className="size-4" />

                    <AlertDescription>

                        Unavailable resources remain in the local
                        inventory. They are not automatically deleted
                        by this synchronization.

                    </AlertDescription>

                </Alert>

            )}

            {report.error && (

                <Alert variant="destructive">

                    <AlertDescription>

                        {report.error}

                        {" "}Resource counts are unavailable when
                        the request does not return a valid report.

                    </AlertDescription>

                </Alert>

            )}

        </div>
    );
}
