import {
    useState,
    type FormEvent,
} from "react";

import {
    Pencil,
    Loader2,
    ArrowRight,
    AlertTriangle,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import {
    useRenameHuggingFaceBucketMutation,
} from "../api/huggingFaceBucketApi";

import type {
    HuggingFaceBucket,
} from "../types/bucket.types";

// --------------------------------------------------
// Types
// --------------------------------------------------

interface RenameBucketDialogProps {

    open: boolean;

    onOpenChange: (open: boolean) => void;

    bucket: HuggingFaceBucket;

    onSuccess?: (bucket: HuggingFaceBucket) => void;

}

// --------------------------------------------------
// Validation
// --------------------------------------------------

const BUCKET_NAME_PATTERN =
    /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;

const BUCKET_NAME_MAX_LENGTH = 96;

// --------------------------------------------------
// Error handling
// --------------------------------------------------

function getErrorMessage(error: unknown): string {

    if (typeof error === "object" && error !== null) {

        if ("data" in error) {

            const data = error.data;

            if (typeof data === "string") {

                return data;

            }

            if (typeof data === "object" && data !== null) {

                if (
                    "message" in data &&
                    typeof data.message === "string"
                ) {

                    return data.message;

                }

                if (
                    "detail" in data &&
                    typeof data.detail === "string"
                ) {

                    return data.detail;

                }

            }

        }

        if (
            "status" in error &&
            error.status === "FETCH_ERROR"
        ) {

            return "Unable to connect to the backend.";

        }

    }

    return "Failed to rename bucket.";

}

// --------------------------------------------------
// Component
// --------------------------------------------------

export default function RenameBucketDialog({

    open,

    onOpenChange,

    bucket,

    onSuccess,

}: RenameBucketDialogProps) {

    // --------------------------------------------------
    // State
    // --------------------------------------------------

    const [newBucketName, setNewBucketName] =
        useState(bucket.bucketName);

    const [formError, setFormError] =
        useState<string | null>(null);

    // --------------------------------------------------
    // Mutation
    // --------------------------------------------------

    const [
        renameBucket,
        {
            isLoading: isRenaming,
            reset: resetMutation,
        },
    ] = useRenameHuggingFaceBucketMutation();

    // --------------------------------------------------
    // Validation
    // --------------------------------------------------

    const normalizedBucketName =
        newBucketName.trim();

    const validBucketName =

        normalizedBucketName.length > 0 &&

        normalizedBucketName.length <=
            BUCKET_NAME_MAX_LENGTH &&

        BUCKET_NAME_PATTERN.test(
            normalizedBucketName
        );

    const nameChanged =

        normalizedBucketName.toLowerCase() !==
        bucket.bucketName.toLowerCase();

    const canSubmit =

        validBucketName &&

        nameChanged &&

        Boolean(bucket.accountId) &&

        Boolean(bucket.owner) &&

        !isRenaming;

    // --------------------------------------------------
    // Reset form
    // --------------------------------------------------

    const resetForm = () => {

        setNewBucketName(bucket.bucketName);

        setFormError(null);

        resetMutation();

    };

    // --------------------------------------------------
    // Dialog open / close
    // --------------------------------------------------

    const handleOpenChange = (nextOpen: boolean) => {

        if (isRenaming) {

            return;

        }

        if (!nextOpen) {

            resetForm();

        }

        onOpenChange(nextOpen);

    };

    // --------------------------------------------------
    // Rename bucket
    // --------------------------------------------------

    const handleSubmit = async (
        event: FormEvent<HTMLFormElement>
    ) => {

        event.preventDefault();

        if (!canSubmit || !bucket.owner) {

            return;

        }

        setFormError(null);

        let renamedBucket: HuggingFaceBucket;

        try {

            renamedBucket = await renameBucket({

                accountId: bucket.accountId,

                owner: bucket.owner,

                bucketName: bucket.bucketName,

                newBucketName: normalizedBucketName,

            }).unwrap();

        } catch (error) {

            const message = getErrorMessage(error);

            setFormError(message);

            toast.error(message);

            return;

        }

        toast.success("Bucket renamed successfully");

        resetForm();

        onOpenChange(false);

        onSuccess?.(renamedBucket);

    };

    // --------------------------------------------------
    // Render
    // --------------------------------------------------

    return (

        <Dialog
            open={open}
            onOpenChange={handleOpenChange}
        >

            <DialogContent
                className="sm:max-w-[500px]"
                onEscapeKeyDown={event => {

                    if (isRenaming) {

                        event.preventDefault();

                    }

                }}
                onPointerDownOutside={event => {

                    if (isRenaming) {

                        event.preventDefault();

                    }

                }}
            >

                <DialogHeader>

                    <DialogTitle className="flex items-center gap-2">

                        <Pencil className="size-5" />

                        Rename Bucket

                    </DialogTitle>

                    <DialogDescription>

                        Change the name of your existing
                        Hugging Face storage bucket.

                    </DialogDescription>

                </DialogHeader>

                <form
                    onSubmit={handleSubmit}
                    className="space-y-5"
                >

                    {/* Current Bucket Name */}

                    <div className="space-y-2">

                        <Label htmlFor="current-bucket-name">

                            Current Bucket Name

                        </Label>

                        <Input
                            id="current-bucket-name"
                            value={bucket.bucketName}
                            disabled
                            className="bg-muted"
                        />

                    </div>

                    {/* New Bucket Name */}

                    <div className="space-y-2">

                        <Label htmlFor="new-bucket-name">

                            New Bucket Name

                            <span className="ml-1 text-destructive">

                                *

                            </span>

                        </Label>

                        <Input
                            id="new-bucket-name"
                            value={newBucketName}
                            placeholder="Enter new bucket name"
                            onChange={event => {

                                setNewBucketName(
                                    event.target.value
                                );

                                setFormError(null);

                            }}
                            disabled={isRenaming}
                            maxLength={BUCKET_NAME_MAX_LENGTH}
                            autoComplete="off"
                            spellCheck={false}
                            required
                            aria-invalid={
                                newBucketName.length > 0 &&
                                !validBucketName
                            }
                        />

                        {newBucketName.length > 0 &&
                            !validBucketName ? (

                                <p className="text-xs text-destructive">

                                    Use letters, numbers,
                                    hyphens, underscores or dots.

                                </p>

                            ) : !nameChanged ? (

                                <p className="text-xs text-muted-foreground">

                                    Enter a different bucket name.

                                </p>

                            ) : (

                                <p className="text-xs text-muted-foreground">

                                    Maximum {BUCKET_NAME_MAX_LENGTH} characters.

                                </p>

                            )}

                    </div>

                    {/* Rename Preview */}

                    {validBucketName && nameChanged && (

                        <div className="space-y-3 rounded-lg border bg-muted/30 p-4">

                            <p className="text-xs font-medium text-muted-foreground">

                                Bucket Identifier Preview

                            </p>

                            <div className="space-y-1">

                                <p className="text-xs text-muted-foreground">

                                    Current Identifier

                                </p>

                                <p className="break-all font-mono text-sm">

                                    {bucket.owner}/{bucket.bucketName}

                                </p>

                            </div>

                            <ArrowRight className="size-4 text-muted-foreground" />

                            <div className="space-y-1">

                                <p className="text-xs text-muted-foreground">

                                    New Identifier

                                </p>

                                <p className="break-all font-mono text-sm font-medium text-primary">

                                    {bucket.owner}/{normalizedBucketName}

                                </p>

                            </div>

                        </div>

                    )}

                    {/* Warning */}

                    <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">

                        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" />

                        <div className="space-y-1">

                            <p className="text-xs font-medium text-amber-600 dark:text-amber-400">

                                Bucket identifier will change

                            </p>

                            <p className="text-xs leading-relaxed text-muted-foreground">

                                Applications, scripts, mount configurations
                                and integrations using the old bucket
                                identifier may need to be updated.

                            </p>

                        </div>

                    </div>

                    {/* API Error */}

                    {formError && (

                        <div
                            role="alert"
                            className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                        >

                            {formError}

                        </div>

                    )}

                    {/* Footer */}

                    <DialogFooter>

                        <Button
                            type="button"
                            variant="outline"
                            disabled={isRenaming}
                            onClick={() =>
                                handleOpenChange(false)
                            }
                        >

                            Cancel

                        </Button>

                        <Button
                            type="submit"
                            disabled={!canSubmit}
                        >

                            {isRenaming ? (

                                <Loader2 className="size-4 animate-spin" />

                            ) : (

                                <Pencil className="size-4" />

                            )}

                            {isRenaming
                                ? "Renaming..."
                                : "Rename Bucket"}

                        </Button>

                    </DialogFooter>

                </form>

            </DialogContent>

        </Dialog>

    );

}