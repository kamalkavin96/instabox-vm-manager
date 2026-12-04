import { RefreshCw, RefreshCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
    fetching: boolean;
    syncing: boolean;
    onRefresh: () => void;
    onSync: () => void;
}

export default function DockerHeaderActions({
    fetching,
    syncing,
    onRefresh,
    onSync,
}: Readonly<Props>) {
    const busy = fetching || syncing;

    return (
        <div className="flex flex-wrap items-center gap-2">

            <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={onRefresh}
            >
                <RefreshCw className={cn(
                    "size-3.5 text-primary",
                    fetching && "animate-spin"
                )} />

                {fetching ? "Reloading..." : "Reload"}
            </Button>

            <Button
                size="sm"
                disabled={busy}
                onClick={onSync}
            >
                <RefreshCcw className={cn(
                    "size-3.5",
                    syncing && "animate-spin"
                )} />

                {syncing ? "Syncing..." : "Sync Now"}
            </Button>

        </div>
    );
}