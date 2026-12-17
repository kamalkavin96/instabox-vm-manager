import { skipToken } from "@reduxjs/toolkit/query";

import AtlasCascadeDeleteDialog
    from "../../common/components/AtlasCascadeDeleteDialog";

import {
    buildAtlasDeleteImpact,
} from "../../common/utils/atlasDelete.utils";

import {
    useGetAtlasOrganizationSummaryQuery,
} from "../api/atlasOrganizationApi";

import type {
    AtlasOrganizationResponse,
} from "../types/atlasOrganization.types";

interface Props {

    open: boolean;

    organization: AtlasOrganizationResponse | null;

    isDeleting?: boolean;

    error?: string | null;

    onOpenChange: (open: boolean) => void;

    onConfirm: () => void | Promise<void>;
}

export default function DeleteAtlasOrganizationDialog({
    open,
    organization,
    isDeleting = false,
    error,
    onOpenChange,
    onConfirm,
}: Props) {

    const resourceId = organization?.id;

    const summaryQuery =
        useGetAtlasOrganizationSummaryQuery(

            open && resourceId
                ? resourceId
                : skipToken,

            {
                refetchOnMountOrArgChange: true,
            },

        );

    const summary = summaryQuery.currentData;

    const impact = summary

        ? buildAtlasDeleteImpact(
            "ORGANIZATION",
            summary,
        )

        : null;

    return (
        <AtlasCascadeDeleteDialog
            open={open}
            target={
                organization
                    ? {
                        id: organization.id,
                        name: organization.organizationName,
                        level: "ORGANIZATION",
                    }
                    : null
            }
            impact={impact}
            isLoadingImpact={
                summaryQuery.isLoading
                || summaryQuery.isFetching
            }
            isImpactError={
                summaryQuery.isError
                || (
                    Boolean(summary)
                    && impact === null
                )
            }
            isDeleting={isDeleting}
            error={error}
            onRetryImpact={() => {

                if (
                    open
                    && resourceId
                    && !summaryQuery.isUninitialized
                ) {

                    void summaryQuery.refetch();

                }

            }}
            onOpenChange={onOpenChange}
            onConfirm={onConfirm}
        />
    );
}
