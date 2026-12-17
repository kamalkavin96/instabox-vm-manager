import { skipToken } from "@reduxjs/toolkit/query";

import AtlasCascadeDeleteDialog
    from "../../common/components/AtlasCascadeDeleteDialog";

import {
    buildAtlasDeleteImpact,
} from "../../common/utils/atlasDelete.utils";

import {
    useGetAtlasProjectSummaryQuery,
} from "../api/atlasProjectApi";

import type {
    AtlasProjectResponse,
} from "../types/atlasProject.types";

interface Props {

    open: boolean;

    project: AtlasProjectResponse | null;

    isDeleting?: boolean;

    error?: string | null;

    onOpenChange: (open: boolean) => void;

    onConfirm: () => void | Promise<void>;
}

export default function DeleteAtlasProjectDialog({
    open,
    project,
    isDeleting = false,
    error,
    onOpenChange,
    onConfirm,
}: Props) {

    const resourceId = project?.id;

    const summaryQuery =
        useGetAtlasProjectSummaryQuery(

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
            "PROJECT",
            summary,
        )

        : null;

    return (
        <AtlasCascadeDeleteDialog
            open={open}
            target={
                project
                    ? {
                        id: project.id,
                        name: project.projectName,
                        level: "PROJECT",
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
