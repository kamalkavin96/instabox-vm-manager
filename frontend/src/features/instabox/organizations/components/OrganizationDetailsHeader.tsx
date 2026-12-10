import {
    Building2,
    ArrowLeft,
    RefreshCw,
} from "lucide-react";

import { Link } from "react-router-dom";

import AppPageHeader from "@/components/common/AppPageHeader";
import AppCopyButton from "@/components/common/AppCopyButton";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import {
    ORGANIZATION_LIST_PATH,
} from "../constants/organizationWorkspace.constants";

import {
    getOrganizationAccent,
} from "../utils/organization.utils";

import type {
    OrganizationDetailsHeaderProps,
} from "../types/organizationWorkspace.types";

export default function OrganizationDetailsHeader({
    organization,
    fetching = false,
    onRefresh,
}: Readonly<OrganizationDetailsHeaderProps>) {

    return (
        <AppPageHeader
            className="mb-2 shrink-0 pb-2"
            bordered={false}

            title={
                organization.organizationName ||
                "Unnamed Organization"
            }

            icon={
                <div
                    className={cn(
                        "flex size-9 shrink-0 items-center",
                        "justify-center rounded-md border",
                        getOrganizationAccent(organization.id)
                    )}
                >
                    <Building2 className="size-5" />
                </div>
            }

            breadcrumb={
                <div className="
                    flex flex-wrap items-center gap-2
                    text-xs text-muted-foreground
                ">
                    <span>Instabox</span>

                    <span>/</span>

                    <Link
                        to={ORGANIZATION_LIST_PATH}
                        className="hover:text-primary hover:underline"
                    >
                        Organizations
                    </Link>

                    <span>/</span>

                    <span className="text-foreground">
                        {organization.organizationName}
                    </span>
                </div>
            }

            metadata={
                <div className="flex min-w-0 items-center gap-1">

                    <span className="
                        break-all font-mono text-xs
                        text-muted-foreground
                    ">
                        {organization.organizationId}
                    </span>

                    <AppCopyButton
                        value={organization.organizationId}
                        label="Organization ID"
                    />

                </div>
            }

            actions={
                <>
                    <Button
                        variant="outline"
                        size="sm"
                        asChild
                    >
                        <Link to={ORGANIZATION_LIST_PATH}>
                            <ArrowLeft className="size-4" />
                            Back
                        </Link>
                    </Button>

                    <Button
                        variant="outline"
                        size="sm"
                        disabled={fetching}
                        onClick={onRefresh}
                    >
                        <RefreshCw
                            className={cn(
                                "size-4 text-primary",
                                fetching && "animate-spin"
                            )}
                        />

                        Refresh
                    </Button>
                </>
            }
        />
    );
}