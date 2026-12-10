import { useMemo } from "react";

import AppCopyButton from "./AppCopyButton";
import { cn } from "@/lib/utils";


interface AppJsonViewerProps {
    data: unknown;
    title?: string;
    copyable?: boolean;
    className?: string;
}


export function AppJsonViewer({
    data,
    title = "JSON",
    copyable = false,
    className,
}: AppJsonViewerProps) {

    const content = useMemo(() => {
        try {
            return JSON.stringify(data, null, 2) ?? "null";
        } catch {
            return null;
        }
    }, [data]);

    return (
        <div
            className={cn(
                "overflow-hidden rounded-lg border",
                className,
            )}
        >
            <div className="flex items-center justify-between border-b bg-muted/40 px-3 py-2">
                <span className="text-xs font-medium">
                    {title}
                </span>

                {copyable && content !== null && (
                    <AppCopyButton
                        value={content}
                        label={title}
                    />
                )}
            </div>

            <pre className="max-h-96 overflow-auto bg-muted/20 p-4 font-mono text-xs leading-relaxed">
                <code>
                    {content ?? "Unable to display JSON data."}
                </code>
            </pre>
        </div>
    );
}