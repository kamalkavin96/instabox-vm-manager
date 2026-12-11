import {
    Users,
    FolderKanban,
    Server,
    type LucideIcon,
} from "lucide-react";


type ResourceType =
    | "accounts"
    | "projects"
    | "services";


const RESOURCE_CONFIG: Record<
    ResourceType,
    {
        title: string;
        icon: LucideIcon;
        description: string;
    }
> = {
    accounts: {
        title: "Accounts",
        icon: Users,
        description:
            "Registered accounts associated with this organization.",
    },

    projects: {
        title: "Projects",
        icon: FolderKanban,
        description:
            "Projects belonging to this organization.",
    },

    services: {
        title: "Services",
        icon: Server,
        description:
            "Cloud services belonging to this organization.",
    },
};


export function OrganizationResourceTab({
    resource,
}: {
    resource: ResourceType;
}) {
    const config = RESOURCE_CONFIG[resource];
    const Icon = config.icon;

    return (
        <section className="rounded-lg border bg-card">

            <div className="flex items-center gap-2 border-b px-4 py-3">

                <Icon className="size-4 text-muted-foreground" />

                <h3 className="text-sm font-semibold">
                    {config.title}
                </h3>

            </div>

            <div className="
                flex min-h-56 flex-col
                items-center justify-center
                gap-3 p-6 text-center
            ">

                <div className="
                    flex size-12 items-center
                    justify-center rounded-lg bg-muted
                ">
                    <Icon className="size-6 text-muted-foreground" />
                </div>

                <div className="space-y-1">

                    <p className="text-sm font-medium">
                        {config.title}
                    </p>

                    <p className="text-xs text-muted-foreground">
                        {config.description}
                    </p>

                    <p className="pt-1 text-xs text-muted-foreground">
                        Resource retrieval API is not connected yet.
                    </p>

                </div>

            </div>

        </section>
    );
}