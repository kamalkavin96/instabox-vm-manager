import {
    Settings,
    RefreshCw,
    ShieldAlert,
} from "lucide-react";

import OrganizationRenameForm from
    "../components/OrganizationRenameForm";

import OrganizationSyncForm from
    "../components/OrganizationSyncForm";

import OrganizationDeleteForm from
    "../components/OrganizationDeleteForm";

import type {
    OrganizationTabProps,
} from "../types/organizationWorkspace.types";

export default function OrganizationSettingsTab({
    organization,
}: Readonly<OrganizationTabProps>) {

    return (
        <div className="space-y-6">

            {/* General Settings */}

            <section className="space-y-3">

                <div className="flex items-center gap-2">

                    <Settings className="
                        size-4 text-muted-foreground
                    " />

                    <h2 className="text-sm font-semibold">
                        General Settings
                    </h2>

                </div>

                <OrganizationRenameForm
                    key={`${organization.organizationId}:${organization.organizationName}`}
                    organization={organization}
                />

            </section>

            {/* Synchronization */}

            <section className="space-y-3">

                <div className="flex items-center gap-2">

                    <RefreshCw className="
                        size-4 text-muted-foreground
                    " />

                    <h2 className="text-sm font-semibold">
                        Synchronization
                    </h2>

                </div>

                <OrganizationSyncForm
                    key={organization.id}
                    organizationId={organization.id}
                />

            </section>

            {/* Danger Zone */}

            <section className="space-y-3">

                <div className="
                    flex items-center gap-2
                    text-destructive
                ">
                    <ShieldAlert className="size-4" />

                    <h2 className="text-sm font-semibold">
                        Danger Zone
                    </h2>
                </div>

                <OrganizationDeleteForm
                    key={`${organization.id}:${organization.organizationName}`}
                    organization={organization}
                />

            </section>

        </div>
    );
}