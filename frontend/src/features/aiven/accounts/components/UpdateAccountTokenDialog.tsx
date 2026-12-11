import { useId, useRef, useState } from "react";

import {
    KeyRound,
    Eye,
    EyeOff,
    Loader2,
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
    aivenAccountApi,
    updateAivenAccountToken,
} from "../services/aivenAccountApi";

import type {
    AivenAccount,
} from "../types/aivenAccount.types";


interface UpdateAccountTokenDialogProps {

    open: boolean;

    account: AivenAccount;

    onClose: () => void;

}


export function UpdateAccountTokenDialog({
    open,
    account,
    onClose,
}: UpdateAccountTokenDialogProps) {

    const dispatch = useAppDispatch();

    const formId = useId();

    const submitting = useRef(false);

    const [apiToken, setApiToken] = useState("");

    const [showToken, setShowToken] = useState(false);

    const [busy, setBusy] = useState(false);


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

            await updateAivenAccountToken(

                account.userId,

                {
                    apiToken: token,
                },

            );


            dispatch(
                aivenAccountApi.util.invalidateTags(
                    AIVEN_HIERARCHY_TAGS,
                ),
            );


            toast.success(
                "API token updated successfully",
                {
                    description:
                        "Account resources have been synchronized.",
                },
            );

            resetForm();

            onClose();

        } catch (error) {

            toast.error(
                error instanceof Error
                    ? error.message
                    : "Unable to update API token",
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
            title="Update API Token"
            description={
                account.realName
                || account.email
                || account.userId
            }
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

                            <KeyRound className="size-4" />

                        )}

                        {busy ? "Updating..." : "Update Token"}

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

                        New API Token

                        <span className="ml-1 text-destructive">
                            *
                        </span>

                    </Label>


                    <div className="relative">

                        <Input
                            id={`${formId}-token`}
                            type={showToken ? "text" : "password"}
                            placeholder="Enter new Aiven API token"
                            value={apiToken}
                            disabled={busy}
                            autoComplete="off"
                            spellCheck={false}
                            required
                            className="pr-10"
                            onChange={(event) =>
                                setApiToken(event.target.value)
                            }
                        />


                        <button
                            type="button"
                            disabled={busy}
                            aria-label={
                                showToken
                                    ? "Hide token"
                                    : "Show token"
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

                </div>


                <div className="
                    flex items-start gap-3
                    rounded-md border
                    border-blue-500/20
                    bg-blue-500/5 p-3
                ">

                    <Info className="
                        mt-0.5 size-4 shrink-0
                        text-blue-600 dark:text-blue-400
                    " />


                    <div className="space-y-1">

                        <p className="text-sm font-medium">

                            Token validation

                        </p>

                        <p className="text-xs text-muted-foreground">

                            The new token must belong to the same
                            Aiven account. Its organizations, projects
                            and services will be synchronized automatically.

                        </p>

                    </div>

                </div>

            </form>

        </AppModal>

    );

}