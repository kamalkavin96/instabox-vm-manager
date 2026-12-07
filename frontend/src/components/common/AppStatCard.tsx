import type { ReactNode } from "react";

import {
    Loader2,
    AlertCircle,
} from "lucide-react";

import {
    Card,
    CardContent,
} from "@/components/ui/card";

type StatColor =
    | "blue"
    | "violet"
    | "green"
    | "amber"
    | "red"
    | "cyan"
    | "neutral";

interface AppStatCardProps {

    title: string;

    value?: number | string;

    icon: ReactNode;

    description?: string;

    color?: StatColor;

    loading?: boolean;

    fetching?: boolean;

    error?: boolean;

    onClick?: () => void;
}

const colorStyles: Record<StatColor, string> = {

    blue:
        "border-blue-500/15 bg-blue-500/10 text-blue-600 dark:text-blue-400",

    violet:
        "border-violet-500/15 bg-violet-500/10 text-violet-600 dark:text-violet-400",

    green:
        "border-emerald-500/15 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",

    amber:
        "border-amber-500/15 bg-amber-500/10 text-amber-600 dark:text-amber-400",

    red:
        "border-red-500/15 bg-red-500/10 text-red-600 dark:text-red-400",

    cyan:
        "border-cyan-500/15 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400",

    neutral:
        "border-border bg-muted text-muted-foreground",
};

export default function AppStatCard({

    title,
    value,
    icon,
    description,
    color = "blue",

    loading = false,
    fetching = false,
    error = false,

    onClick,

}: AppStatCardProps) {

    const content = (

        <>

            <div className="flex min-w-0 items-start justify-between gap-3">

                <div className="min-w-0 flex-1">

                    <p
                        title={title}
                        className="
                            truncate text-xs
                            font-medium text-muted-foreground
                        "
                    >

                        {title}

                    </p>

                    <div className="mt-2 flex min-h-9 items-center gap-2">

                        {loading ? (

                            <Loader2 className="size-6 animate-spin text-muted-foreground" />

                        ) : error ? (

                            <div className="flex items-center gap-1.5 text-xs text-destructive">

                                <AlertCircle className="size-4" />

                                Unavailable

                            </div>

                        ) : (

                            <>

                                <span
                                    className="
                                        text-3xl font-semibold
                                        tracking-tight tabular-nums
                                        text-foreground
                                    "
                                >

                                    {typeof value === "number"
                                        ? value.toLocaleString()
                                        : value ?? "—"}

                                </span>

                                {fetching && (

                                    <Loader2 className="size-3.5 animate-spin text-muted-foreground" />

                                )}

                            </>

                        )}

                    </div>

                </div>

                <div
                    className={`
                        flex size-10 shrink-0
                        items-center justify-center
                        rounded-lg border
                        [&_svg]:size-5
                        ${colorStyles[color]}
                    `}
                >

                    {icon}

                </div>

            </div>

            {description && (

                <p
                    title={description}
                    className="
                        mt-2 truncate text-[11px]
                        text-muted-foreground
                    "
                >

                    {description}

                </p>

            )}

        </>
    );

    return (

        <Card
            className="
                h-full min-w-0 gap-0
                rounded-xl border border-border
                bg-card py-0 shadow-sm
                transition-all duration-200
                hover:border-primary/30
                hover:shadow-md
            "
        >

            <CardContent className="p-0">

                {onClick ? (

                    <button
                        type="button"
                        onClick={onClick}
                        className="
                            block w-full min-w-0
                            rounded-xl p-4 text-left
                            focus-visible:outline-none
                            focus-visible:ring-2
                            focus-visible:ring-ring
                        "
                    >

                        {content}

                    </button>

                ) : (

                    <div className="min-w-0 p-4">

                        {content}

                    </div>

                )}

            </CardContent>

        </Card>
    );
}