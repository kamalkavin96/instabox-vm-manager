import type {
    ReactNode,
} from "react";

import {
    Database,
} from "lucide-react";

import type {
    LucideIcon,
} from "lucide-react";

import {
    cn,
} from "@/lib/utils";


interface AtlasEmptyStateProps {

    title?: string;

    description?: string;

    icon?: LucideIcon;

    action?: ReactNode;

    className?: string;

}


export default function AtlasEmptyState({

    title = "No resources found",

    description = "There are no resources available to display.",

    icon: Icon = Database,

    action,

    className,

}: AtlasEmptyStateProps) {

    return (

        <div

            className={cn(

                "flex min-h-64 flex-col items-center justify-center gap-4 rounded-lg border border-dashed p-8 text-center",

                className,

            )}

        >

            <div className="flex size-14 items-center justify-center rounded-full bg-muted">

                <Icon className="size-7 text-muted-foreground" />

            </div>

            <div className="space-y-1">

                <h3 className="font-semibold">

                    {title}

                </h3>

                <p className="max-w-md text-sm text-muted-foreground">

                    {description}

                </p>

            </div>

            {action}

        </div>

    );

}