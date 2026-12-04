import {
    CirclePlay,
    CircleStop,
    CirclePause,
    RefreshCw,
    CircleHelp,
    CircleAlert,
    Box,
} from "lucide-react";

import { cn } from "@/lib/utils";

import type {
    DockerContainer,
} from "../types/docker.types";

import { getContainerState } from "../utils/docker.utils";

const STATE_CONFIG = {
    running: {
        icon: CirclePlay,
        label: "Running",
        color: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
    },

    stopped: {
        icon: CircleStop,
        label: "Stopped",
        color: "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300",
    },

    paused: {
        icon: CirclePause,
        label: "Paused",
        color: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
    },

    restarting: {
        icon: RefreshCw,
        label: "Restarting",
        color: "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300",
    },

    dead: {
        icon: CircleAlert,
        label: "Dead",
        color: "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300",
    },

    created: {
        icon: Box,
        label: "Created",
        color: "bg-muted text-muted-foreground",
    },

    removing: {
        icon: RefreshCw,
        label: "Removing",
        color: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
    },

    unknown: {
        icon: CircleHelp,
        label: "Unknown",
        color: "bg-muted text-muted-foreground",
    },
};

interface Props {
    container: DockerContainer;
}

export default function DockerStateBadge({
    container,
}: Readonly<Props>) {
    const state = getContainerState(container);

    const config =
        STATE_CONFIG[state as keyof typeof STATE_CONFIG] ||
        STATE_CONFIG.unknown;

    const Icon = config.icon;

    return (
        <div className="flex flex-col items-start gap-1">
            <span className={cn(
                "inline-flex items-center gap-1.5 whitespace-nowrap",
                "rounded-sm px-2 py-1 text-[10px] font-semibold uppercase",
                config.color
            )}>
                <Icon className={cn(
                    "size-3",
                    state === "restarting" && "animate-spin"
                )} />

                {config.label}
            </span>

            {container.status && (
                <span
                    title={container.status}
                    className="max-w-48 truncate text-[10px] text-muted-foreground"
                >
                    {container.status}
                </span>
            )}
        </div>
    );
}