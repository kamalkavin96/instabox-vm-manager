import {
    Activity,
    History,
} from "lucide-react";

import OrganizationSection from
    "../components/OrganizationSection";

import type {
    OrganizationTabProps,
} from "../types/organizationWorkspace.types";

export default function OrganizationActivityTab({
    organization,
}: Readonly<OrganizationTabProps>) {

    return (
        <OrganizationSection
            title="Organization Activity"
            description={`Activity history for ${organization.organizationName}`}
            icon={Activity}
        >
            <div className="
                flex min-h-64 flex-col
                items-center justify-center gap-3
                text-center
            ">
                <div className="
                    flex size-14 items-center
                    justify-center rounded-full bg-muted
                ">
                    <History className="
                        size-7 text-muted-foreground
                    " />
                </div>

                <h3 className="text-sm font-semibold">
                    Activity history is not connected
                </h3>

                <p className="
                    max-w-md text-xs leading-relaxed
                    text-muted-foreground
                ">
                    Organization synchronization, machine lifecycle
                    operations, credential changes and administrative
                    events will appear here after the activity API
                    is integrated.
                </p>

            </div>
        </OrganizationSection>
    );
}