import { Building2 } from "lucide-react";

import { Link } from "react-router-dom";

import { cn } from "@/lib/utils";

import AppCopyButton from "@/components/common/AppCopyButton";

import type { Organization } from "../types/organization.types";

import {
    getOrganizationAccent,
} from "../utils/organization.utils";

interface OrganizationNameCellProps {
    organization: Organization;
}

export default function OrganizationNameCell({
    organization,
}: Readonly<OrganizationNameCellProps>) {

    return (

        <div className="flex min-w-0 items-center gap-3">

            {/* Organization Icon */}

            <div
                className={cn(
                    "flex size-9 shrink-0",
                    "items-center justify-center",
                    "rounded-md border",
                    getOrganizationAccent(organization.id)
                )}
            >

                <Building2 className="size-4" />

            </div>

            {/* Organization Name and ID */}

            <div className="min-w-0">

                <Link
                    to={`/instabox/organizations/${organization.id}`}
                    onClick={(event) =>
                        event.stopPropagation()
                    }
                    className="
                        block w-fit
                        text-sm font-semibold
                        text-foreground
                        hover:underline
                    "
                >

                    {organization.organizationName ||
                        "Unnamed Organization"}

                </Link>

                <div
                    className="flex items-center gap-1"
                    onClick={(event) =>
                        event.stopPropagation()
                    }
                >

                    <span
                        title={organization.organizationId}
                        className="
                            max-w-[300px] truncate
                            select-text font-mono
                            text-[11px]
                            text-muted-foreground
                        "
                    >

                        {organization.organizationId || "-"}

                    </span>

                    <AppCopyButton
                        value={organization.organizationId ?? ""}
                        label="Organization ID"
                    />

                </div>

            </div>

        </div>

    );

}