import { useId, useRef, useState } from "react";

import {
    KeyRound,
    Loader2,
    Plus,
    Eye,
    EyeOff,
    Info,
} from "lucide-react";

import { toast } from "sonner";

import AppModal from "@/components/common/AppModal";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { useAppDispatch } from "@/store/hooks";

import {
    AIVEN_HIERARCHY_TAGS,
} from "../../api/aivenApiTags";

import {
    addAivenAccount,
    aivenAccountApi,
} from "../services/aivenAccountApi";


interface AddAccountDialogProps {
    open: boolean;
    onClose: () => void;
}


export function AddAccountDialog({
    open,
    onClose,
}: AddAccountDialogProps) {

    const formId = useId();

    const dispatch = useAppDispatch();

    const [apiToken, setApiToken] = useState("");

    const [showToken, setShowToken] = useState(false);

    const [busy, setBusy] = useState(false);

    const submitting = useRef(false);


    function resetForm() {

        setApiToken("");

        setShowToken(false);

    }


    function handleClose() {

        if (submitting.current) return;

        resetForm();

        onClose();

    }


    async function handleSubmit(
        event: React.FormEvent<HTMLFormElement>,
    ) {

        event.preventDefault();

        if (submitting.current) return;

        const token = apiToken.trim();

        if (!token) {

            toast.error("API token is required");

            return;

        }

        submitting.current = true;

        setBusy(true);

        try {

            const result = await addAivenAccount({
                apiToken: token,
            });

            dispatch(
                aivenAccountApi.util.invalidateTags(
                    AIVEN_HIERARCHY_TAGS,
                ),
            );

            toast.success(
                "Account saved successfully",
                {
                    description:
                        `${result.organizations} organizations, `
                        + `${result.projects} projects and `
                        + `${result.services} services processed.`,
                },
            );

            resetForm();

            onClose();

        } catch (error) {

            toast.error(
                error instanceof Error
                    ? error.message
                    : "Unable to add account",
            );

        } finally {

            submitting.current = false;

            setBusy(false);

        }

    }


    return (

        <AppModal
            open={open}
            onClose={handleClose}
            title="Add Account"
            description="Register an Aiven account using its API token."
            icon={<KeyRound className="size-5" />}
            busy={busy}
            width={500}
            height={340}
            footer={

                <div className="flex justify-end gap-2">

                    <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        onClick={handleClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        type="submit"
                        form={formId}
                        disabled={busy || !apiToken.trim()}
                    >

                        {busy ? (
                            <Loader2 className="size-4 animate-spin" />
                        ) : (
                            <Plus className="size-4" />
                        )}

                        {busy ? "Adding..." : "Add Account"}

                    </Button>

                </div>

            }
        >

            <form
                id={formId}
                className="space-y-4"
                onSubmit={handleSubmit}
            >

                <div className="space-y-2">

                    <Label htmlFor={`${formId}-token`}>

                        API Token

                        <span className="ml-1 text-destructive">
                            *
                        </span>

                    </Label>

                    <div className="relative">

                        <Input
                            id={`${formId}-token`}
                            type={showToken ? "text" : "password"}
                            placeholder="Enter Aiven API token"
                            value={apiToken}
                            disabled={busy}
                            autoComplete="off"
                            spellCheck={false}
                            className="pr-10"
                            required
                            onChange={(event) =>
                                setApiToken(event.target.value)
                            }
                        />

                        <button
                            type="button"
                            disabled={busy}
                            aria-label={
                                showToken ? "Hide token" : "Show token"
                            }
                            className="
                                absolute right-3 top-1/2
                                -translate-y-1/2
                                text-muted-foreground
                                hover:text-foreground
                            "
                            onClick={() =>
                                setShowToken((previous) => !previous)
                            }
                        >

                            {showToken ? (
                                <EyeOff className="size-4" />
                            ) : (
                                <Eye className="size-4" />
                            )}

                        </button>

                    </div>

                    <p className="text-xs text-muted-foreground">
                        Your API token is encrypted by the backend.
                    </p>

                </div>


                <div className="
                    flex items-start gap-3
                    rounded-md border
                    border-blue-500/20
                    bg-blue-500/5
                    p-3
                ">

                    <Info className="
                        mt-0.5 size-4 shrink-0
                        text-blue-600 dark:text-blue-400
                    " />

                    <div className="space-y-1">

                        <p className="text-sm font-medium">
                            Automatic synchronization
                        </p>

                        <p className="text-xs text-muted-foreground">
                            Organizations, projects and services
                            associated with this account will be
                            imported automatically.
                        </p>

                    </div>

                </div>

            </form>

        </AppModal>

    );

}