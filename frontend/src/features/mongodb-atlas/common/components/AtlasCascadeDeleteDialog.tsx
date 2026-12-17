import {
    Trash2,
    TriangleAlert,
    Loader2,
    ShieldAlert,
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

import AtlasDeleteConfirmation
    from "./AtlasDeleteConfirmation";

import {
    useAtlasDeleteConfirmation,
} from "../hooks/useAtlasDeleteConfirmation";

import {
    ATLAS_DELETE_LABELS,
} from "../utils/atlasDelete.utils";

import type {
    AtlasDeleteTarget,
    AtlasDeleteImpact,
} from "../types/atlasDelete.types";

interface Props {

    open: boolean;

    target: AtlasDeleteTarget | null;

    impact: AtlasDeleteImpact | null;

    isLoadingImpact?: boolean;

    isImpactError?: boolean;

    isDeleting?: boolean;

    error?: string | null | undefined;

    onRetryImpact?: (() => void) | undefined;

    onOpenChange: (open: boolean) => void;

    onConfirm: () => void | Promise<void>;
}

function CascadeDeleteContent({
    target,
    impact,
    isLoadingImpact = false,
    isImpactError = false,
    isDeleting = false,
    error,
    onRetryImpact,
    onOpenChange,
    onConfirm,
}: Omit<Props, "target"> & {
    target: AtlasDeleteTarget;
}) {

    const confirmation =
        useAtlasDeleteConfirmation();

    const busy =
        isDeleting || confirmation.isSubmitting;

    const label =
        ATLAS_DELETE_LABELS[target.level];

    const canDelete =

        confirmation.isConfirmed

        && impact !== null

        && !isLoadingImpact

        && !isImpactError

        && !busy;

    const close = () => {

        if (
            !busy
            && !confirmation.isLocked()
        ) {

            onOpenChange(false);

        }
    };

    return (
        <Dialog
            open
            onOpenChange={open => {

                if (!open) {
                    close();
                }

            }}
        >

            <DialogContent className="flex max-h-[90dvh] flex-col overflow-hidden sm:max-w-lg">

                <DialogHeader>

                    <DialogTitle className="flex items-center gap-2 text-destructive">

                        <Trash2 className="size-5" />

                        Remove {label} Locally

                    </DialogTitle>

                    <DialogDescription>

                        Remove this resource and its dependent
                        records from Cloud Manager.

                    </DialogDescription>

                </DialogHeader>

                <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-1">

                    <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">

                        <TriangleAlert className="mt-0.5 size-5 shrink-0 text-destructive" />

                        <div className="min-w-0 space-y-1">

                            <p className="text-xs text-muted-foreground">

                                Selected {label}

                            </p>

                            <p className="break-all font-semibold">

                                {target.name}

                            </p>

                            <p className="break-all font-mono text-xs text-muted-foreground">

                                {target.id}

                            </p>

                        </div>

                    </div>

                    <AtlasDeleteImpactSummary
                        impact={impact}
                        isLoading={isLoadingImpact}
                        isError={isImpactError}
                        disabled={busy}
                        onRetry={onRetryImpact}
                    />

                    <Alert variant="destructive">

                        <ShieldAlert className="size-4" />

                        <AlertDescription className="space-y-2">

                            <p className="font-medium">

                                This local deletion cannot be undone.

                            </p>

                            <p>

                                Actual MongoDB Atlas resources
                                will not be deleted.

                            </p>

                            <p>

                                Saved local connection profiles
                                and their credentials will be removed.

                            </p>

                            {target.level === "ACCOUNT" && (

                                <p>

                                    The locally saved Atlas API
                                    credentials will also be removed.

                                </p>

                            )}

                            <p>

                                Synchronization may import remote
                                resources again, but deleted local
                                credentials will not be restored.

                            </p>

                        </AlertDescription>

                    </Alert>

                    <AtlasDeleteConfirmation
                        value={confirmation.confirmation}
                        disabled={busy}
                        onChange={confirmation.setConfirmation}
                    />

                    {(error || confirmation.submissionError) && (

                        <Alert variant="destructive">

                            <AlertDescription>

                                Unable to confirm local deletion.
                                Refresh the resource and verify its
                                current state before retrying.

                            </AlertDescription>

                        </Alert>

                    )}

                </div>

                <DialogFooter>

                    <Button
                        variant="outline"
                        disabled={busy}
                        onClick={close}
                    >

                        Cancel

                    </Button>

                    <Button
                        variant="destructive"
                        disabled={!canDelete}
                        onClick={() => {

                            if (canDelete) {

                                void confirmation.submit(
                                    onConfirm,
                                );

                            }

                        }}
                    >

                        {busy ? (

                            <Loader2 className="mr-2 size-4 animate-spin" />

                        ) : (

                            <Trash2 className="mr-2 size-4" />

                        )}

                        {busy
                            ? "Removing..."
                            : "Remove Locally"}

                    </Button>

                </DialogFooter>

            </DialogContent>

        </Dialog>
    );
}

export default function AtlasCascadeDeleteDialog(
    props: Props,
) {

    if (!props.open || !props.target) {

        return null;

    }

    return (
        <CascadeDeleteContent
            key={`${props.target.level}:${props.target.id}`}
            {...props}
            target={props.target}
        />
    );
}
