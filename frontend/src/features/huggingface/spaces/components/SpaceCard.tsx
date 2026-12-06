import {
    ArrowUpRight,
    Box,
    Clock,
    Cpu,
    Database,
    ExternalLink,
    Globe,
    Heart,
    Layers,
    Lock,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import SpaceStatusBadge from "./SpaceStatusBadge";

import type { HuggingFaceSpace } from "../types/space.types";

interface Props {
    space: HuggingFaceSpace;
    onView: (space: HuggingFaceSpace) => void;
}

const formatBytes = (bytes: number | null): string => {

    if (bytes == null) return "N/A";
    if (bytes === 0) return "0 B";

    const units = ["B", "KB", "MB", "GB", "TB"];

    const index = Math.min(
        Math.floor(Math.log(bytes) / Math.log(1024)),
        units.length - 1
    );

    return `${(bytes / Math.pow(1024, index)).toFixed(1)} ${units[index]}`;
};

export default function SpaceCard({
    space,
    onView,
}: Props) {

    return (
        <div className="group flex flex-col rounded-xl border bg-card shadow-sm transition-all hover:shadow-md">

            {/* Header */}

            <div className="flex items-start justify-between gap-3 p-5">

                <div className="flex min-w-0 items-center gap-3">

                    <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border bg-muted text-2xl">
                        {space.emoji || <Box className="size-6" />}
                    </div>

                    <div className="min-w-0">

                        <h3
                            className="cursor-pointer truncate font-semibold hover:text-primary"
                            onClick={() => onView(space)}
                        >
                            {space.title || space.spaceName}
                        </h3>

                        <p className="truncate text-xs text-muted-foreground">
                            {space.spaceId}
                        </p>

                    </div>
                </div>

                <SpaceStatusBadge stage={space.stage} />

            </div>

            {/* Description */}

            <div className="px-5 pb-4">

                <p className="line-clamp-2 min-h-10 text-sm text-muted-foreground">
                    {space.description || "No description available"}
                </p>

                <div className="mt-3 flex flex-wrap gap-2">

                    <Badge variant="secondary" className="capitalize">
                        {space.sdk || "Unknown SDK"}
                    </Badge>

                    <Badge variant="outline" className="gap-1">

                        {space.privateSpace === true ? (
                            <Lock className="size-3" />
                        ) : (
                            <Globe className="size-3" />
                        )}

                        {space.visibility ??
                            (space.privateSpace == null
                                ? "Unknown"
                                : space.privateSpace
                                    ? "Private"
                                    : "Public")}
                    </Badge>

                    {space.disabled && (
                        <Badge variant="destructive">
                            Disabled
                        </Badge>
                    )}

                </div>

            </div>

            {/* Resource Information */}

            <div className="grid grid-cols-2 gap-3 border-t p-5">

                <div className="rounded-lg bg-muted/40 p-3">

                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Cpu className="size-3.5" />
                        Hardware
                    </div>

                    <p className="mt-1 truncate text-sm font-semibold">
                        {space.currentHardware || "N/A"}
                    </p>

                </div>

                <div className="rounded-lg bg-muted/40 p-3">

                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Database className="size-3.5" />
                        Repository Storage
                    </div>

                    <p className="mt-1 text-sm font-semibold">
                        {formatBytes(space.usedStorage)}
                    </p>

                </div>

                <div className="rounded-lg bg-muted/40 p-3">

                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Layers className="size-3.5" />
                        Replicas
                    </div>

                    <p className="mt-1 text-sm font-semibold">
                        {space.currentReplicas ?? "N/A"}
                        {" / "}
                        {space.requestedReplicas ?? "N/A"}
                    </p>

                </div>

                <div className="rounded-lg bg-muted/40 p-3">

                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Heart className="size-3.5" />
                        Likes
                    </div>

                    <p className="mt-1 text-sm font-semibold">
                        {space.likes ?? "N/A"}
                    </p>

                </div>

            </div>

            {/* Last Synced */}

            <div className="flex items-center gap-2 px-5 pb-4 text-xs text-muted-foreground">

                <Clock className="size-3.5 shrink-0" />

                <span>
                    Synced:{" "}
                    {space.syncedAt
                        ? new Date(space.syncedAt).toLocaleString()
                        : "Never"}
                </span>

            </div>

            {/* Footer */}

            <div className="mt-auto flex items-center justify-between gap-2 border-t px-5 py-3">

                <Button
                    variant="outline"
                    size="sm"
                    asChild
                >
                    <a
                        href={space.repositoryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <ExternalLink className="size-3.5" />
                        Repository
                    </a>
                </Button>

                <Button
                    size="sm"
                    onClick={() => onView(space)}
                >
                    Manage
                    <ArrowUpRight className="size-3.5" />
                </Button>

            </div>

        </div>
    );
}