import type { ReactNode } from "react";

interface AtlasDetailFieldProps {
    label: string;
    children?: ReactNode;
    className?: string;
}

export default function AtlasDetailField({
    label,
    children,
    className = "",
}: AtlasDetailFieldProps) {

    return (
        <div className={`min-w-0 space-y-1 ${className}`}>

            <dt className="text-xs text-muted-foreground">
                {label}
            </dt>

            <dd className="break-words text-sm font-medium">
                {children ?? "—"}
            </dd>

        </div>
    );
}
