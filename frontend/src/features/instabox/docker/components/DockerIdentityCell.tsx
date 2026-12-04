import {
    Container,
    Layers,
    HardDrive,
    Network,
    Server,
} from "lucide-react";

import AppCopyButton from "@/components/common/AppCopyButton";
import { cn } from "@/lib/utils";

type IdentityType =
    | "container"
    | "image"
    | "volume"
    | "network"
    | "machine";

const IDENTITY_CONFIG = {
    container: {
        icon: Container,
        color: "bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-900",
    },

    image: {
        icon: Layers,
        color: "bg-violet-50 text-violet-600 border-violet-200 dark:bg-violet-950/50 dark:text-violet-400 dark:border-violet-900",
    },

    volume: {
        icon: HardDrive,
        color: "bg-orange-50 text-orange-600 border-orange-200 dark:bg-orange-950/50 dark:text-orange-400 dark:border-orange-900",
    },

    network: {
        icon: Network,
        color: "bg-cyan-50 text-cyan-600 border-cyan-200 dark:bg-cyan-950/50 dark:text-cyan-400 dark:border-cyan-900",
    },

    machine: {
        icon: Server,
        color: "bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-900",
    },
};

interface Props {
    type: IdentityType;
    name?: string | null;
    id?: string | null;
    showCopy?: boolean;
}

export default function DockerIdentityCell({
    type,
    name,
    id,
    showCopy = true,
}: Readonly<Props>) {
    const config = IDENTITY_CONFIG[type];
    const Icon = config.icon;

    return (
        <div className="flex min-w-0 items-center gap-2.5">
            <div className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-md border",
                config.color
            )}>
                <Icon className="size-4" />
            </div>

            <div className="min-w-0">
                <p
                    title={name ?? ""}
                    className="max-w-64 truncate text-xs font-semibold text-foreground"
                >
                    {name || "-"}
                </p>

                {id && (
                    <div className="flex items-center gap-1">
                        <span
                            title={id}
                            className="max-w-56 select-text truncate font-mono text-[10px] text-muted-foreground"
                        >
                            {id}
                        </span>

                        {showCopy && (
                            <AppCopyButton
                                value={id}
                                label={`${type} ID`}
                            />
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}