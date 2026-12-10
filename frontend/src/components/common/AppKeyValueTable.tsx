import type { ReactNode } from "react";

import AppCopyButton from "./AppCopyButton";
import { cn } from "@/lib/utils";


export interface AppKeyValueRow {
    id: string;
    label: string;
    value: ReactNode;
    copyValue?: string;
    monospace?: boolean;
}


interface AppKeyValueTableProps {
    items: readonly AppKeyValueRow[];
    className?: string;
}


export function AppKeyValueTable({
    items,
    className,
}: AppKeyValueTableProps) {

    return (
        <dl
            className={cn(
                "divide-y overflow-hidden rounded-lg border",
                className,
            )}
        >
            {items.map((item) => (
                <div
                    key={item.id}
                    className="grid gap-1 px-4 py-3 sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-4"
                >
                    <dt className="text-sm font-medium text-muted-foreground">
                        {item.label}
                    </dt>

                    <dd className="flex min-w-0 items-center gap-2 text-sm">
                        <div
                            className={cn(
                                "min-w-0 break-all",
                                item.monospace && "font-mono",
                            )}
                        >
                            {item.value ?? "—"}
                        </div>

                        {item.copyValue !== undefined && (
                            <AppCopyButton
                                value={item.copyValue}
                                label={item.label}
                            />
                        )}
                    </dd>
                </div>
            ))}
        </dl>
    );
}