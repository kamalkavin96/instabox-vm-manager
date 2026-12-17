import {
    RefreshCw,
    Check,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

import AtlasSyncProgress
    from "./AtlasSyncProgress";

import AtlasSyncResultSummary
    from "./AtlasSyncResultSummary";

import AtlasSyncResourceTable
    from "./AtlasSyncResourceTable";

import type {
    AtlasSyncOperation,
    AtlasSyncReport,
} from "../types/atlasSyncResult.types";

interface Props {

    open: boolean;

    operation: AtlasSyncOperation | null;

    report: AtlasSyncReport | null;

    pendingResults?: number;

    onClose: () => void;
}

export default function AtlasSyncResultDialog({
    open,
    operation,
    report,
    pendingResults = 0,
    onClose,
}: Props) {

    const isRunning =
        operation !== null && report === null;

    return (
        <Dialog
            open={open}
            onOpenChange={value => {

                if (!value && !isRunning) {

                    onClose();

                }

            }}
        >

            <DialogContent className="flex max-h-[90dvh] flex-col overflow-hidden sm:max-w-4xl">

                <DialogHeader>

                    <DialogTitle className="flex items-center gap-2">

                        <RefreshCw
                            className={
                                isRunning
                                    ? "size-5 animate-spin"
                                    : "size-5"
                            }
                        />

                        {isRunning
                            ? "Synchronizing Resources"
                            : "Synchronization Result"}

                    </DialogTitle>

                    <DialogDescription>

                        {operation?.title
                            ?? "MongoDB Atlas synchronization"}

                    </DialogDescription>

                </DialogHeader>

                <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-1">

                    {isRunning && operation && (

                        <AtlasSyncProgress
                            key={operation.id}
                            operation={operation}
                        />

                    )}

                    {report && (

                        <>

                            <AtlasSyncResultSummary
                                report={report}
                            />

                            <AtlasSyncResourceTable
                                report={report}
                            />

                        </>

                    )}

                </div>

                <DialogFooter>

                    {pendingResults > 0 && (

                        <p className="mr-auto self-center text-xs text-muted-foreground">

                            {pendingResults} additional
                            synchronization operation(s)

                        </p>

                    )}

                    <Button
                        disabled={isRunning}
                        onClick={onClose}
                    >

                        <Check className="mr-2 size-4" />

                        {pendingResults > 0
                            ? "Next Result"
                            : "Close"}

                    </Button>

                </DialogFooter>

            </DialogContent>

        </Dialog>
    );
}
