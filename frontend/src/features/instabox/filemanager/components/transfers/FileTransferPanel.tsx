import {
    useState,
} from "react";

import {

    ArrowLeftRight,

    ChevronDown,

    ChevronUp,

    X,

    Trash2,

} from "lucide-react";

import {
    Button,
} from "@/components/ui/button";

import {
    Progress,
} from "@/components/ui/progress";

import {
    useFileTransfers,
} from "../../hooks/useFileTransfers";

import {
    formatFileSize,
} from "../../utils/fileManager.utils";

import FileTransferItem from
    "./FileTransferItem";

export default function FileTransferPanel() {

    const [collapsed, setCollapsed] =
        useState(false);

    const {

        transfers,

        statistics,

        panelOpen,

        setPanelOpen,

        cancel,

        retry,

        remove,

        clearFinished,

    } = useFileTransfers();

    if (!panelOpen) return null;

    const finishedCount =

        statistics.completed +

        statistics.failed +

        statistics.cancelled;

    return (

        <aside className="fixed bottom-4 right-4 z-40 flex w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border bg-background shadow-xl">

            {/* Header */}

            <div className="flex items-center gap-2 border-b bg-muted/30 px-3 py-2">

                <ArrowLeftRight className="size-4 text-primary" />

                <div className="min-w-0 flex-1">

                    <p className="text-sm font-semibold">

                        File transfers

                    </p>

                    <p className="text-[10px] text-muted-foreground">

                        {statistics.active} active · {statistics.queued} queued

                    </p>

                </div>

                <Button

                    variant="ghost"

                    size="icon"

                    className="size-7"

                    aria-label={
                        collapsed
                            ? "Expand transfers"
                            : "Collapse transfers"
                    }

                    onClick={() =>
                        setCollapsed(
                            (previous) => !previous
                        )
                    }
                >

                    {collapsed ? (

                        <ChevronUp className="size-4" />

                    ) : (

                        <ChevronDown className="size-4" />

                    )}

                </Button>

                <Button

                    variant="ghost"

                    size="icon"

                    className="size-7"

                    aria-label="Hide transfer panel"

                    onClick={() =>
                        setPanelOpen(false)
                    }
                >

                    <X className="size-4" />

                </Button>

            </div>

            {/* Overall progress */}

            {statistics.total > 0 && (

                <div className="space-y-2 border-b px-3 py-2">

                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">

                        <span>

                            {finishedCount} of {statistics.total} finished

                        </span>

                        <span>

                            {statistics.progress}%

                        </span>

                    </div>

                    <Progress

                        value={statistics.progress}

                        className="h-1.5"
                    />

                    {statistics.speed > 0 && (

                        <p className="text-[10px] text-muted-foreground">

                            Total speed: {formatFileSize(
                                statistics.speed
                            )}/s

                        </p>

                    )}

                </div>

            )}

            {!collapsed && (

                <>

                    <div className="max-h-[50dvh] overflow-auto">

                        {transfers.length === 0 ? (

                            <div className="flex flex-col items-center justify-center gap-2 p-8 text-muted-foreground">

                                <ArrowLeftRight className="size-8" />

                                <p className="text-xs">

                                    No file transfers

                                </p>

                            </div>

                        ) : (

                            [...transfers]
                                .reverse()
                                .map((transfer) => (

                                    <FileTransferItem

                                        key={transfer.id}

                                        transfer={transfer}

                                        onCancel={cancel}

                                        onRetry={retry}

                                        onRemove={remove}
                                    />

                                ))

                        )}

                    </div>

                    <div className="flex items-center justify-between border-t p-2">

                        <span className="text-[10px] text-muted-foreground">

                            {statistics.completed} completed · {statistics.failed} failed

                        </span>

                        <Button

                            variant="ghost"

                            size="sm"

                            className="h-7 text-xs"

                            disabled={!finishedCount}

                            onClick={clearFinished}
                        >

                            <Trash2 className="size-3.5" />

                            Clear finished

                        </Button>

                    </div>

                </>

            )}

        </aside>
    );
}