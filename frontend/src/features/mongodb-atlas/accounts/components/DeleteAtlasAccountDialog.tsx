import { skipToken } from "@reduxjs/toolkit/query";

import AtlasCascadeDeleteDialog
    from "../../common/components/AtlasCascadeDeleteDialog";

import {
    buildAtlasDeleteImpact,
} from "../../common/utils/atlasDelete.utils";

import {
    useGetAtlasAccountSummaryQuery,
} from "../api/atlasAccountApi";

import type {
    AtlasAccountResponse,
} from "../types/atlasAccount.types";

interface Props {

    open: boolean;

    account: AtlasAccountResponse | null;

    isDeleting?: boolean;

    error?: string | null;

    onOpenChange: (open: boolean) => void;

    onConfirm: () => void | Promise<void>;
}

export default function DeleteAtlasAccountDialog({
    open,
    account,
    isDeleting = false,
    error,
    onOpenChange,
    onConfirm,
}: Props) {

    const resourceId = account?.id;

    const summaryQuery =
        useGetAtlasAccountSummaryQuery(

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
            "ACCOUNT",
            summary,
        )

        : null;

    return (
        <AtlasCascadeDeleteDialog
            open={open}
            target={
                account
                    ? {
                        id: account.id,
                        name: account.accountName,
                        level: "ACCOUNT",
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
