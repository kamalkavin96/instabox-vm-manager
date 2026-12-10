import { useState } from "react";

import {
    ArrowLeft,
    KeyRound,
    Pencil,
} from "lucide-react";

import {
    Link,
    useNavigate,
} from "react-router-dom";

import AppPageHeader from "@/components/common/AppPageHeader";

import {
    AppLoadingState,
} from "@/components/common/AppLoadingState";

import {
    AppErrorState,
} from "@/components/common/AppErrorState";

import {
    AppKeyValueTable,
} from "@/components/common/AppKeyValueTable";

import {
    AppSectionCard,
} from "@/components/common/AppSectionCard";

import { Button } from "@/components/ui/button";

import { useAppSelector } from "@/store/hooks";

import {
    AIVEN_PATHS,
} from "../../constants/aiven.paths";

import {
    useAivenResourceParams,
} from "../../hooks/useAivenResourceParams";

import {
    selectAivenDisplayTimeZone,
} from "../../store/aiven.selectors";

import {
    normalizeAivenError,
} from "../../utils/aivenError.utils";

import {
    formatAivenDateTime,
} from "../../utils/aivenFormat.utils";

import { skipToken } from "@reduxjs/toolkit/query";

import {
    useGetAivenCredentialQuery,
} from "../services/aivenCredentialApi";

import {
    CredentialStatusBadge,
} from "../components/CredentialStatusBadge";

import {
    CredentialActions,
} from "../components/CredentialActions";

import {
    CredentialDialog,
} from "../components/CredentialDialog";


export default function CredentialDetailsPage() {

    const navigate = useNavigate();

    const [editOpen, setEditOpen] =
        useState(false);

    const {
        credentialId,
        hasInvalidCredentialParam,
    } = useAivenResourceParams();

    const timeZone = useAppSelector(
        selectAivenDisplayTimeZone,
    );

    const {
        currentData: credential,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetAivenCredentialQuery(
        credentialId ?? skipToken,
    );


    if (
        hasInvalidCredentialParam ||
        credentialId === null
    ) {

        return (
            <AppErrorState
                title="Invalid Credential"
                description="The credential identifier is invalid."
                onRetry={() =>
                    navigate(AIVEN_PATHS.CREDENTIALS)
                }
                retryLabel="Back to Credentials"
            />
        );

    }


    if ((isLoading || isFetching) && !credential) {

        return (
            <AppLoadingState
                title="Loading credential..."
            />
        );

    }


    if (isError && !credential) {

        const normalized =
            normalizeAivenError(error);

        return (
            <AppErrorState
                title={normalized.title}
                description={normalized.message}
                errorCode={normalized.status}
                onRetry={() => refetch()}
            />
        );

    }


    if (!credential) {

        return (
            <AppErrorState
                title="Credential not available"
                description="Unable to retrieve the credential."
            />
        );

    }


    return (
        <div className="space-y-4">

            <AppPageHeader
                title={credential.name}
                subtitle="Aiven credential details"
                icon={<KeyRound className="size-5" />}
                breadcrumb={
                    <Link
                        to={AIVEN_PATHS.CREDENTIALS}
                        className="flex items-center gap-2 hover:text-foreground"
                    >
                        <ArrowLeft className="size-3" />
                        Aiven / Credentials
                    </Link>
                }
                badge={
                    <CredentialStatusBadge
                        credential={credential}
                    />
                }
                actions={
                    <>
                        <Button
                            variant="outline"
                            onClick={() => setEditOpen(true)}
                        >
                            <Pencil className="size-4" />
                            Edit
                        </Button>

                        <CredentialActions
                            credential={credential}
                            onEdit={() => setEditOpen(true)}
                            showDetails={false}
                            onDeleted={() =>
                                navigate(
                                    AIVEN_PATHS.CREDENTIALS,
                                )
                            }
                        />
                    </>
                }
            />

            {isError && (
                <p
                    role="alert"
                    className="text-sm text-destructive"
                >
                    {normalizeAivenError(error).message}
                </p>
            )}

            <div className="grid gap-4 xl:grid-cols-2">

                <AppSectionCard
                    title="Credential Information"
                    icon={KeyRound}
                >
                    <AppKeyValueTable
                        items={[
                            {
                                id: "id",
                                label: "Credential ID",
                                value: credential.id,
                                copyValue: String(
                                    credential.id,
                                ),
                            },
                            {
                                id: "name",
                                label: "Name",
                                value: credential.name,
                            },
                            {
                                id: "token",
                                label: "API Token",
                                value: credential.maskedToken,
                                monospace: true,
                            },
                            {
                                id: "description",
                                label: "Description",
                                value:
                                    credential.description ||
                                    "—",
                            },
                            {
                                id: "enabled",
                                label: "Enabled",
                                value: credential.enabled
                                    ? "Yes"
                                    : "No",
                            },
                        ]}
                    />
                </AppSectionCard>

                <AppSectionCard
                    title="Validation and Activity"
                >
                    <AppKeyValueTable
                        items={[
                            {
                                id: "status",
                                label: "Validation Status",
                                value: (
                                    <CredentialStatusBadge
                                        credential={credential}
                                    />
                                ),
                            },
                            {
                                id: "expiration",
                                label: "Expires At",
                                value:
                                    credential.expiresAt
                                        ? formatAivenDateTime(
                                            credential.expiresAt,
                                            timeZone,
                                        )
                                        : "No expiration",
                            },
                            {
                                id: "validated",
                                label: "Last Validated",
                                value: formatAivenDateTime(
                                    credential.lastValidatedAt,
                                    timeZone,
                                ),
                            },
                            {
                                id: "synced",
                                label: "Last Synced",
                                value: formatAivenDateTime(
                                    credential.lastSyncedAt,
                                    timeZone,
                                ),
                            },
                            {
                                id: "created",
                                label: "Created At",
                                value: formatAivenDateTime(
                                    credential.createdAt,
                                    timeZone,
                                ),
                            },
                            {
                                id: "updated",
                                label: "Updated At",
                                value: formatAivenDateTime(
                                    credential.updatedAt,
                                    timeZone,
                                ),
                            },
                        ]}
                    />
                </AppSectionCard>

            </div>

            <CredentialDialog
                open={editOpen}
                credential={credential}
                onClose={() => setEditOpen(false)}
            />

        </div>
    );

}