import type { LucideIcon } from "lucide-react";


interface ServiceStatCardProps {

    title: string;
    value: number;
    icon: LucideIcon;
    iconClassName: string;
    loading?: boolean;
}


export function ServiceStatCard({
    title,
    value,
    icon: Icon,
    iconClassName,
    loading = false,
}: ServiceStatCardProps) {

    return (
        <div className="
            flex items-center gap-3 rounded-lg
            border bg-card px-4 py-3
        ">

            <div className={`
                flex size-10 shrink-0 items-center
                justify-center rounded-md
                ${iconClassName}
            `}>
                <Icon className="size-5" />
            </div>

            <div className="min-w-0 space-y-0.5">

                <p className="text-xs font-medium text-muted-foreground">
                    {title}
                </p>

                {loading ? (

                    <div className="
                        h-7 w-12 animate-pulse rounded bg-muted
                    " />

                ) : (

                    <p className="
                        text-2xl font-semibold leading-7
                        tracking-tight tabular-nums
                    ">
                        {value}
                    </p>

                )}

            </div>

        </div>
    );
}