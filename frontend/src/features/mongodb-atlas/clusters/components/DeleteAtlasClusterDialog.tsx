import { skipToken } from "@reduxjs/toolkit/query";

import AtlasCascadeDeleteDialog
    from "../../common/components/AtlasCascadeDeleteDialog";

import {
    buildAtlasDeleteImpact,
} from "../../common/utils/atlasDelete.utils";

import {
    useGetAtlasClusterSummaryQuery,
} from "../api/atlasClusterApi";

import type {
    AtlasClusterResponse,
} from "../types/atlasCluster.types";

interface Props {

    open: boolean;

    cluster: AtlasClusterResponse | null;

    isDeleting?: boolean;

    error?: string | null;

    onOpenChange: (open: boolean) => void;

    onConfirm: () => void | Promise<void>;
}

export default function DeleteAtlasClusterDialog({
    open,
    cluster,
    isDeleting = false,
    error,
    onOpenChange,
    onConfirm,
}: Props) {

    const resourceId = cluster?.id;

    const summaryQuery =
        useGetAtlasClusterSummaryQuery(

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
            "CLUSTER",
            summary,
        )

        : null;

    return (
        <AtlasCascadeDeleteDialog
            open={open}
            target={
                cluster
                    ? {
                        id: cluster.id,
                        name: cluster.clusterName,
                        level: "CLUSTER",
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
