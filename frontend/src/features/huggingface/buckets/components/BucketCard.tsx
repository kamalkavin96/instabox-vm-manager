import {
    Database,
    Files,
    Globe,
    Clock,
    ExternalLink,
    ArrowRight,
    HardDrive,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import BucketVisibilityBadge from "./BucketVisibilityBadge";

import type {
    HuggingFaceBucket,
} from "../types/bucket.types";

import {
    formatBytes,
    formatDate,
} from "../utils/bucket.utils";

interface Props {
    bucket: HuggingFaceBucket;
    onView: (bucket: HuggingFaceBucket) => void;
}

const BucketCard = ({
    bucket,
    onView,
}: Props) => {

    return (
        <div className="group flex flex-col overflow-hidden rounded-xl border bg-card transition-all hover:border-primary/40 hover:shadow-sm">

            {/* Header */}

            <div className="flex items-start gap-3 p-5">

                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Database className="size-6" />
                </div>

                <div className="min-w-0 flex-1">

                    <button
                        onClick={() => onView(bucket)}
                        className="block max-w-full truncate text-left font-semibold hover:text-primary"
                    >
                        {bucket.bucketName}
                    </button>

                    <p className="mt-1 truncate text-xs text-muted-foreground">
                        {bucket.bucketId}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2">

                        <BucketVisibilityBadge
                            privateBucket={bucket.privateBucket}
                        />

                        <Badge variant="secondary">
                            Storage Bucket
                        </Badge>

                    </div>

                </div>

            </div>

            {/* Storage statistics */}

            <div className="grid grid-cols-2 gap-3 px-5 pb-5">

                <div className="rounded-lg border bg-muted/30 p-3">

                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <HardDrive className="size-3.5" />
                        Storage
                    </div>

                    <p className="mt-2 text-lg font-semibold">
                        {formatBytes(bucket.size)}
                    </p>

                </div>

                <div className="rounded-lg border bg-muted/30 p-3">

                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Files className="size-3.5" />
                        Total Files
                    </div>

                    <p className="mt-2 text-lg font-semibold">
                        {bucket.totalFiles?.toLocaleString() ?? "N/A"}
                    </p>

                </div>

                <div className="col-span-2 rounded-lg border bg-muted/30 p-3">

                    <div className="flex items-center justify-between">

                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Globe className="size-3.5" />
                            CDN Regions
                        </div>

                        <span className="text-sm font-medium">
                            {bucket.cdnRegions?.length ?? 0}
                        </span>

                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">

                        {bucket.cdnRegions?.length ? (

                            bucket.cdnRegions.map((region, index) => (

                                <Badge
                                    key={`${region.provider}-${region.region}-${index}`}
                                    variant="outline"
                                    className="uppercase"
                                >
                                    {region.provider} · {region.region}
                                </Badge>

                            ))

                        ) : (

                            <span className="text-xs text-muted-foreground">
                                No CDN regions reported
                            </span>

                        )}

                    </div>

                </div>

            </div>

            {/* Last synchronized */}

            <div className="mt-auto px-5 pb-4">

                <div className="flex items-center gap-2 text-xs text-muted-foreground">

                    <Clock className="size-3.5" />

                    Last synced: {formatDate(bucket.syncedAt)}

                </div>

            </div>

            {/* Footer */}

            <div className="flex items-center justify-between gap-2 border-t bg-muted/20 px-5 py-3">

                <Button variant="ghost" size="sm" asChild>

                    <a
                        href={bucket.bucketUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <ExternalLink className="size-4" />
                        Open
                    </a>

                </Button>

                <Button
                    size="sm"
                    onClick={() => onView(bucket)}
                >
                    Manage
                    <ArrowRight className="size-4" />
                </Button>

            </div>

        </div>
    );
};

export default BucketCard;