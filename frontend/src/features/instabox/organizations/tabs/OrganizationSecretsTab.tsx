import {
    KeyRound,
    ShieldCheck,
    LockKeyhole,
    Webhook,
    Terminal,
    FolderKey,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";

import OrganizationSection from
    "../components/OrganizationSection";

import type {
    OrganizationTabProps,
} from "../types/organizationWorkspace.types";

export default function OrganizationSecretsTab({
    organization,
}: Readonly<OrganizationTabProps>) {

    const secretCategories = [
        {
            name: "Organization API Key",
            description: "Instabox organization authentication",
            icon: KeyRound,
        },
        {
            name: "SSH Credentials",
            description: "Secure shell authentication credentials",
            icon: Terminal,
        },
        {
            name: "SFTP Credentials",
            description: "File transfer authentication credentials",
            icon: FolderKey,
        },
        {
            name: "Webhook Secrets",
            description: "Webhook signature verification",
            icon: Webhook,
        },
        {
            name: "Custom Secrets",
            description: "Application and integration credentials",
            icon: LockKeyhole,
        },
    ];

    return (
        <div className="space-y-4">

            <div className="
                flex items-start gap-3
                rounded-md border border-border
                bg-muted/30 p-4
            ">
                <ShieldCheck className="
                    mt-0.5 size-5 shrink-0 text-primary
                " />

                <div>
                    <h3 className="text-sm font-semibold">
                        Organization Secret Manager
                    </h3>

                    <p className="
                        mt-1 text-xs leading-relaxed
                        text-muted-foreground
                    ">
                        Manage sensitive credentials for{" "}
                        {organization.organizationName}.
                        Secret values should remain encrypted
                        and protected by access controls.
                    </p>
                </div>
            </div>

            <OrganizationSection
                title="Secret Categories"
                description="Organization credentials and integrations"
                icon={KeyRound}
                contentClassName="p-0"
            >
                <div className="divide-y divide-border">

                    {secretCategories.map((item) => {

                        const Icon = item.icon;

                        return (
                            <div
                                key={item.name}
                                className="
                                    flex items-center gap-3
                                    px-5 py-4
                                "
                            >
                                <div className="
                                    flex size-9 shrink-0
                                    items-center justify-center
                                    rounded-md bg-muted
                                ">
                                    <Icon className="size-4" />
                                </div>

                                <div className="min-w-0 flex-1">

                                    <h3 className="text-sm font-medium">
                                        {item.name}
                                    </h3>

                                    <p className="
                                        mt-1 text-xs
                                        text-muted-foreground
                                    ">
                                        {item.description}
                                    </p>

                                </div>

                                <Badge variant="outline">
                                    Integration pending
                                </Badge>

                            </div>
                        );
                    })}

                </div>
            </OrganizationSection>

        </div>
    );
}