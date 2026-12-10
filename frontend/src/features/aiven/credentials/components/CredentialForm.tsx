import {
    useState,
    type FormEvent,
} from "react";

import { Eye, EyeOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import type {
    AivenCredential,
    AivenCredentialFormMode,
    AivenCredentialFormValues,
} from "../types/aivenCredential.types";


interface CredentialFormProps {
    formId: string;
    mode: AivenCredentialFormMode;
    credential?: AivenCredential;
    busy?: boolean;
    onSubmit: (
        values: AivenCredentialFormValues,
    ) => Promise<void>;
}


function toLocalDateTime(
    value?: string | null,
): string {

    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    const local = new Date(
        date.getTime() -
        date.getTimezoneOffset() * 60000,
    );

    return local.toISOString().slice(0, 16);

}


export function CredentialForm({
    formId,
    mode,
    credential,
    busy = false,
    onSubmit,
}: CredentialFormProps) {

    const [values, setValues] =
        useState<AivenCredentialFormValues>({

            name: credential?.name ?? "",

            apiToken: "",

            description: credential?.description ?? "",

            enabled: credential?.enabled ?? true,

            expiresAt: toLocalDateTime(
                credential?.expiresAt,
            ),

        });

    const [showToken, setShowToken] =
        useState(false);

    const [error, setError] =
        useState<string | null>(null);


    function updateField<
        K extends keyof AivenCredentialFormValues
    >(
        key: K,
        value: AivenCredentialFormValues[K],
    ) {

        setValues((previous) => ({
            ...previous,
            [key]: value,
        }));

        setError(null);

    }


    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {

        event.preventDefault();

        if (busy) return;

        const name = values.name.trim();
        const apiToken = values.apiToken.trim();

        if (!name || name.length > 100) {

            setError("Enter a valid credential name.");
            return;

        }

        if (mode === "create" && !apiToken) {

            setError("API token is required.");
            return;

        }

        if (apiToken.length > 8192) {

            setError("API token is too long.");
            return;

        }

        if (values.description.length > 1000) {

            setError("Description is too long.");
            return;

        }

        const expirationChanged =
            values.expiresAt !==
            toLocalDateTime(credential?.expiresAt);

        if (values.expiresAt && expirationChanged) {

            const expiration =
                new Date(values.expiresAt).getTime();

            if (
                !Number.isFinite(expiration) ||
                expiration <= Date.now()
            ) {

                setError(
                    "Expiration must be in the future.",
                );

                return;

            }

        }

        await onSubmit({
            ...values,
            name,
            apiToken,
        });

    }


    return (
        <form
            id={formId}
            onSubmit={handleSubmit}
            className="space-y-5"
            autoComplete="off"
        >
            <fieldset
                disabled={busy}
                className="space-y-5"
            >
                <div className="space-y-2">
                    <Label htmlFor={`${formId}-name`}>
                        Credential Name *
                    </Label>

                    <Input
                        id={`${formId}-name`}
                        value={values.name}
                        maxLength={100}
                        required
                        placeholder="My Aiven Account"
                        onChange={(event) =>
                            updateField(
                                "name",
                                event.target.value,
                            )
                        }
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor={`${formId}-token`}>
                        {mode === "create"
                            ? "API Token *"
                            : "Replace API Token"}
                    </Label>

                    <div className="relative">
                        <Input
                            id={`${formId}-token`}
                            type={
                                showToken
                                    ? "text"
                                    : "password"
                            }
                            value={values.apiToken}
                            maxLength={8192}
                            required={mode === "create"}
                            autoComplete="new-password"
                            spellCheck={false}
                            className="pr-10 font-mono"
                            placeholder={
                                mode === "edit"
                                    ? "Leave blank to keep existing token"
                                    : "Enter Aiven API token"
                            }
                            onChange={(event) =>
                                updateField(
                                    "apiToken",
                                    event.target.value,
                                )
                            }
                        />

                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute right-0 top-0"
                            aria-label={
                                showToken
                                    ? "Hide token"
                                    : "Show token"
                            }
                            onClick={() =>
                                setShowToken((value) => !value)
                            }
                        >
                            {showToken
                                ? <EyeOff className="size-4" />
                                : <Eye className="size-4" />}
                        </Button>
                    </div>

                    {mode === "edit" && (
                        <p className="text-xs text-muted-foreground">
                            Current token: {credential?.maskedToken}
                        </p>
                    )}
                </div>

                <div className="space-y-2">
                    <Label htmlFor={`${formId}-description`}>
                        Description
                    </Label>

                    <Textarea
                        id={`${formId}-description`}
                        value={values.description}
                        maxLength={1000}
                        rows={3}
                        onChange={(event) =>
                            updateField(
                                "description",
                                event.target.value,
                            )
                        }
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor={`${formId}-expiration`}>
                        Expiration
                    </Label>

                    <Input
                        id={`${formId}-expiration`}
                        type="datetime-local"
                        value={values.expiresAt}
                        required={
                            mode === "edit" &&
                            credential?.expiresAt != null
                        }
                        onChange={(event) =>
                            updateField(
                                "expiresAt",
                                event.target.value,
                            )
                        }
                    />

                    <p className="text-xs text-muted-foreground">
                        Uses your browser's local timezone.
                    </p>
                </div>

                {mode === "edit" && (
                    <label className="flex items-center gap-2 text-sm">
                        <input
                            type="checkbox"
                            checked={values.enabled}
                            onChange={(event) =>
                                updateField(
                                    "enabled",
                                    event.target.checked,
                                )
                            }
                        />

                        Credential enabled
                    </label>
                )}
            </fieldset>

            {error && (
                <p
                    role="alert"
                    className="text-sm text-destructive"
                >
                    {error}
                </p>
            )}
        </form>
    );

}