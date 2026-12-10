import type { LucideIcon } from "lucide-react";

import AppPageHeader from "@/components/common/AppPageHeader";

interface Props {
    title: string;
    description?: string;
    icon: LucideIcon;
}

export default function AivenPage({
    title,
    description,
    icon: Icon,
}: Readonly<Props>) {

    return (
        <div className="min-w-0">

            <AppPageHeader
                title={title}
                subtitle={description}
                breadcrumb={`Aiven / ${title}`}
                icon={
                    <Icon className="size-6 text-primary" />
                }
            />

            <div className="
                flex min-h-72 flex-col
                items-center justify-center gap-3
                rounded-md border border-dashed
                text-muted-foreground
            ">
                <Icon className="size-10 opacity-40" />

                <h2 className="text-sm font-medium">
                    {title}
                </h2>

                <p className="text-xs">
                    Feature coming soon
                </p>
            </div>

        </div>
    );
}