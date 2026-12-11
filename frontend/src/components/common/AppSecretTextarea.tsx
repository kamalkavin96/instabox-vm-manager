import { useState } from "react";

import {
    Eye,
    EyeOff,
    Upload,
    Trash2,
    ShieldCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import { Textarea } from "@/components/ui/textarea";

interface Props {

    id: string;

    value: string;

    disabled?: boolean;

    maxLength?: number;

    placeholder?: string;

    accept?: string;

    onChange: (value: string) => void;
}

export function AppSecretTextarea({

    id,

    value,

    disabled = false,

    maxLength = 65536,

    placeholder = "Paste or upload secret content",

    accept = ".pem,.key,.txt",

    onChange,

}: Props) {

    const [visible, setVisible] =
        useState(false);

    const [error, setError] =
        useState<string | null>(null);

    async function handleFile(
        file: File | undefined,
    ) {

        if (!file || disabled) {

            return;
        }

        setError(null);

        if (file.size > maxLength * 4) {

            setError("File exceeds the allowed size.");

            return;
        }

        try {

            const content = await file.text();

            if (content.length > maxLength) {

                setError("Secret exceeds the allowed length.");

                return;
            }

            onChange(content);

            setVisible(false);

        } catch {

            setError("Unable to read the selected file.");
        }
    }

    return (
        <div className="space-y-2">

            <div className="flex flex-wrap gap-2">

                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={disabled}
                    onClick={() =>
                        setVisible((previous) => !previous)
                    }
                >

                    {visible ? (

                        <EyeOff className="size-4" />

                    ) : (

                        <Eye className="size-4" />

                    )}

                    {visible ? "Hide" : "Edit / Reveal"}

                </Button>

                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={disabled}
                    onClick={() =>

                        document
                            .getElementById(`${id}-file`)
                            ?.click()
                    }
                >

                    <Upload className="size-4" />

                    Upload

                </Button>

                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={disabled || !value}
                    onClick={() => {

                        onChange("");

                        setVisible(false);

                        setError(null);
                    }}
                >

                    <Trash2 className="size-4" />

                    Clear

                </Button>

                <input
                    id={`${id}-file`}
                    type="file"
                    accept={accept}
                    className="hidden"
                    disabled={disabled}
                    onChange={(event) => {

                        const file =
                            event.target.files?.[0];

                        event.target.value = "";

                        void handleFile(file);
                    }}
                />

            </div>

            {visible && !disabled ? (

                <Textarea
                    id={id}
                    value={value}
                    maxLength={maxLength}
                    placeholder={placeholder}
                    spellCheck={false}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    className="min-h-36 font-mono text-xs"
                    onChange={(event) =>
                        onChange(event.target.value)
                    }
                />

            ) : (

                <div className="flex min-h-24 items-center justify-center gap-2 rounded-md border bg-muted/20 p-4">

                    <ShieldCheck className="size-5 text-muted-foreground" />

                    <span className="text-sm text-muted-foreground">

                        {value

                            ? "Secret loaded — hidden"

                            : "No secret loaded"}

                    </span>

                </div>

            )}

            {error && (

                <p className="text-xs text-destructive">

                    {error}

                </p>

            )}

            <p className="text-xs text-muted-foreground">

                Secret content is not persisted to browser storage.

            </p>

        </div>
    );
}