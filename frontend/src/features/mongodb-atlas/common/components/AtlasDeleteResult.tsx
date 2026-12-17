import {
    CircleCheck,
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

import {
    Alert,
    AlertDescription,
} from "@/components/ui/alert";

import AtlasDeleteImpactSummary
    from "./AtlasDeleteImpactSummary";

import {
    ATLAS_DELETE_LABELS,
    buildActualDeleteImpact,
} from "../utils/atlasDelete.utils";

import {
    formatAtlasDateTime,
} from "../utils/atlasFormat.utils";

import type {
    AtlasDeleteResultEntry,
} from "../types/atlasDelete.types";

interface Props {

    entry: AtlasDeleteResultEntry;

    pendingResults?: number;

    onClose: () => void;
}

export default function AtlasDeleteResult({
    entry,
    pendingResults = 0,
    onClose,
}: Props) {

    const impact =
        buildActualDeleteImpact(entry.response);

    const label =
        ATLAS_DELETE_LABELS[entry.level];

    return (
        <Dialog
            open
            onOpenChange={open => {

                if (!open) {
                    onClose();
                }

            }}
        >

            <DialogContent className="flex max-h-[90dvh] flex-col overflow-hidden sm:max-w-lg">

                <DialogHeader>

                    <DialogTitle>

                        Local Deletion Result

                    </DialogTitle>

                    <DialogDescription>

                        {label} removal completed.

                    </DialogDescription>

                </DialogHeader>

                <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-1">

                    <div className="space-y-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-6 text-center">

                        <CircleCheck className="mx-auto size-12 text-emerald-500" />

                        <h3 className="text-lg font-semibold">

                            Successfully Removed

                        </h3>

                        <p className="text-sm text-muted-foreground">

                            The backend confirmed local deletion.

                        </p>

                    </div>

                    <AtlasDeleteImpactSummary
                        impact={impact}
                        actual
                    />

                    <div className="space-y-3 rounded-lg border p-4">

                        <div>

                            <p className="text-xs text-muted-foreground">

                                Resource ID

                            </p>

                            <p className="break-all font-mono text-xs">

                                {entry.response.resourceId}

                            </p>

                        </div>

                        <div>

                            <p className="text-xs text-muted-foreground">

                                Completed At

                            </p>

                            <p className="text-sm font-medium">

                                {formatAtlasDateTime(
                                    entry.response.timestamp,
                                )}

                            </p>

                        </div>

                    </div>

                    <Alert>

                        <AlertDescription>

                            No remote MongoDB Atlas resources
                            were deleted by this local removal.

                        </AlertDescription>

                    </Alert>

                </div>

                <DialogFooter>

                    <Button onClick={onClose}>

                        <Check className="mr-2 size-4" />

                        {pendingResults > 0
                            ? "Next Result"
                            : "Done"}

                    </Button>

                </DialogFooter>

            </DialogContent>

        </Dialog>
    );
}
