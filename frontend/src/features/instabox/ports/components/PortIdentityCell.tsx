import { Network, Server } from "lucide-react";

import AppCopyButton from "@/components/common/AppCopyButton";
import { cn } from "@/lib/utils";

interface Props {
    name?: string | null;
    id?: string | null;
    type: "port" | "machine";
}

export default function PortIdentityCell({
    name,
    id,
    type,
}: Readonly<Props>) {
    const Icon = type === "port" ? Network : Server;

    return (
        <div className="flex min-w-0 items-center gap-2.5">
            <div className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-md border",
                type === "port"
                    ? "border-violet-200 bg-violet-50 text-violet-600 dark:border-violet-900 dark:bg-violet-950/50 dark:text-violet-400"
                    : "border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-400"
            )}>
                <Icon className="size-4" />
            </div>

            <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-foreground">
                    {name || (type === "port" ? "Unnamed Port" : "Unnamed Machine")}
                </p>

                <div className="flex items-center gap-1">
                    <span
                        title={id ?? ""}
                        className="max-w-56 select-text truncate font-mono text-[10px] text-muted-foreground"
                    >
                        {id || "-"}
                    </span>

                    {id && (
                        <AppCopyButton
                            value={id}
                            label={type === "port" ? "Port ID" : "Machine ID"}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}