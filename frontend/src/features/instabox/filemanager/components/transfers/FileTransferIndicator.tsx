import {

    ArrowLeftRight,

    Loader2,

} from "lucide-react";

import {
    Button,
} from "@/components/ui/button";

import {
    useFileTransfers,
} from "../../hooks/useFileTransfers";

export default function FileTransferIndicator() {

    const {

        statistics,

        panelOpen,

        setPanelOpen,

    } = useFileTransfers();

    const pendingCount =

        statistics.active +

        statistics.queued;

    return (

        <Button

            variant="outline"

            size="sm"

            className="relative h-8 gap-2"

            title="File transfer manager"

            aria-label="File transfer manager"

            onClick={() =>
                setPanelOpen(!panelOpen)
            }
        >

            {statistics.active > 0 ? (

                <Loader2 className="size-3.5 animate-spin" />

            ) : (

                <ArrowLeftRight className="size-3.5" />

            )}

            <span className="hidden sm:inline">

                Transfers

            </span>

            {pendingCount > 0 && (

                <span className="flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground">

                    {pendingCount}

                </span>

            )}

            {statistics.failed > 0 && (

                <span className="absolute -right-1 -top-1 size-2.5 rounded-full border-2 border-background bg-destructive" />

            )}

        </Button>
    );
}