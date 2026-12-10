import { Code2 } from "lucide-react";

import AppCopyButton from "@/components/common/AppCopyButton";

import {
    AppSectionCard,
} from "@/components/common/AppSectionCard";

interface Props {
    title: string;
    description?: string;
    language?: string;
    code: string | null;
}

export function PostgresConnectionCodeBlock({
    title,
    description,
    language = "text",
    code,
}: Props) {

    const available =
        typeof code === "string" &&
        code.trim().length > 0;

    return (
        <AppSectionCard
            title={title}
            description={description}
            icon={Code2}
            actions={
                available && code !== null ? (
                    <AppCopyButton
                        value={code}
                        label="Copy"
                    />
                ) : undefined
            }
        >

            {available ? (

                <div className="overflow-hidden rounded-md border">

                    <div className="border-b bg-muted/50 px-3 py-2 text-xs font-medium text-muted-foreground">
                        {language}
                    </div>

                    <pre
                        tabIndex={0}
                        className="max-h-[420px] overflow-auto bg-muted/20 p-4 text-xs leading-relaxed"
                    >
                        <code>{code}</code>
                    </pre>

                </div>

            ) : (

                <p className="text-sm text-muted-foreground">
                    Configuration is not available.
                </p>

            )}

        </AppSectionCard>
    );
}