import { useId, useRef, useState } from "react";

import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";

import AppModal from "@/components/common/AppModal";
import { Button } from "@/components/ui/button";

import { useAppDispatch } from "@/store/hooks";

import {
    AIVEN_API_TAGS,
    aivenTags,
} from "../../api/aivenApiTags";

import {
    getAivenErrorMessage,
} from "../../utils/aivenError.utils";

import {
    useAivenCredential,
} from "../../hooks/useAivenCredential";

import {
    aivenCredentialApi,
} from "../services/aivenCredentialApi";

import {
    createAivenCredential,
    updateAivenCredential,
} from "../services/aivenCredentialCommands";

import type {
    AivenCredential,
    AivenCredentialFormValues,
} from "../types/aivenCredential.types";

import {
    CredentialForm,
} from "./CredentialForm";

import {
    isCredentialUsable,
} from "./CredentialStatusBadge";


interface CredentialDialogProps {
    open: boolean;
    credential?: AivenCredential;
    onClose: () => void;
}


export function CredentialDialog({
    open,
    credential,
    onClose,
}: CredentialDialogProps) {

    const formId = useId();

    const dispatch = useAppDispatch();

    const {
        credentialId,
        clearCredential,
    } = useAivenCredential();

    const [busy, setBusy] = useState(false);

    const submitting = useRef(false);

    const isEdit = credential !== undefined;


    async function handleSubmit(
        values: AivenCredentialFormValues,
    ) {

        if (submitting.current) return;

        submitting.current = true;

        setBusy(true);

        try {

            const expiration = values.expiresAt
                ? new Date(values.expiresAt).toISOString()
                : undefined;

            const existingExpiration =
                credential?.expiresAt
                    ? new Date(
                        credential.expiresAt,
                    ).toISOString()
                    : undefined;

            // Avoid resubmitting an unchanged expiration.
            const expirationChanged =
                expiration?.slice(0, 16) !==
                existingExpiration?.slice(0, 16);

            const result = credential

                ? await updateAivenCredential(
                    credential.id,
                    {
                        name: values.name,
                        description: values.description,
                        enabled: values.enabled,

                        ...(values.apiToken
                            ? { apiToken: values.apiToken }
                            : {}),

                        ...(expirationChanged && expiration
                            ? { expiresAt: expiration }
                            : {}),
                    },
                )

                : await createAivenCredential({
                    name: values.name,
                    apiToken: values.apiToken,
                    description: values.description,
                    expiresAt: expiration,
                });


            dispatch(
                aivenCredentialApi.util.invalidateTags([

                    aivenTags.list(
                        AIVEN_API_TAGS.CREDENTIAL,
                    ),

                    aivenTags.resource(
                        AIVEN_API_TAGS.CREDENTIAL,
                        result.id,
                    ),

                ]),
            );


            if (
                credentialId === result.id &&
                !isCredentialUsable(result)
            ) {

                clearCredential();

            }


            toast.success(
                isEdit
                    ? "Credential updated successfully"
                    : "Credential created successfully",
            );

            onClose();

        } catch (error) {

            toast.error(
                getAivenErrorMessage(error),
            );

        } finally {

            submitting.current = false;

            setBusy(false);

        }

    }


    return (
        <AppModal
            open={open}
            onClose={onClose}
            title={
                isEdit
                    ? "Edit Credential"
                    : "Add Credential"
            }
            description="Manage Aiven API access credentials."
            icon={<KeyRound className="size-5" />}
            busy={busy}
            width={560}
            height={620}
            footer={
                <div className="flex justify-end gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        type="submit"
                        form={formId}
                        disabled={busy}
                    >
                        {busy && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        {busy
                            ? "Saving..."
                            : isEdit
                                ? "Save Changes"
                                : "Create Credential"}
                    </Button>
                </div>
            }
        >
            {open && (
                <CredentialForm
                    key={credential?.id ?? "create"}
                    formId={formId}
                    mode={isEdit ? "edit" : "create"}
                    credential={credential}
                    busy={busy}
                    onSubmit={handleSubmit}
                />
            )}
        </AppModal>
    );

}