import { useState } from "react";

import {
    Users,
    ArrowLeft,
    Pencil,
    Info,
    ShieldCheck,
    KeyRound,
} from "lucide-react";

import {
    Link,
    useParams,
    useNavigate,
    useSearchParams,
} from "react-router-dom";

import { skipToken } from "@reduxjs/toolkit/query";

import AppPageHeader from "@/components/common/AppPageHeader";

import {
    AppLoadingState,
} from "@/components/common/AppLoadingState";

import {
    AppErrorState,
} from "@/components/common/AppErrorState";

import {
    AppEmptyState,
} from "@/components/common/AppEmptyState";

import {
    AppSectionCard,
} from "@/components/common/AppSectionCard";

import {
    AppKeyValueTable,
} from "@/components/common/AppKeyValueTable";

import {
    AppResourceTabs,
} from "@/components/common/AppResourceTabs";

import {
    AppStatusBadge,
} from "@/components/common/AppStatusBadge";

import { Button } from "@/components/ui/button";

import { useAppSelector } from "@/store/hooks";

import {
    AivenCredentialSelector,
} from "@/features/aiven/components/AivenCredentialSelector";

import {
    useAivenCredential,
} from "../../hooks/useAivenCredential";

import {
    AIVEN_PATHS,
} from "../../constants/aiven.paths";

import {
    selectAivenDisplayTimeZone,
} from "../../store/aiven.selectors";

import {
    normalizeAivenError,
} from "../../utils/aivenError.utils";

import {
    formatAivenDateTime,
} from "../../utils/aivenFormat.utils";

import {
    useGetAivenAccountsQuery,
    useGetAivenAccountQuery,
} from "../services/aivenAccountApi";

import {
    AccountDialog,
} from "../components/AccountDialog";

import {
    AccountActions,
} from "../components/AccountActions";

import {
    AccountAccessTable,
} from "../components/AccountAccessTable";

import {
    AuthenticationTab,
} from "../authentication/AuthenticationTab";

import type {
    AivenAccount,
} from "../types/aivenAccount.types";


export default function AccountDetailsPage() {

    const { accountId } =
        useParams<{ accountId: string }>();

    const { credentialId } =
        useAivenCredential();

    if (!accountId?.trim()) {

        return (
            <AppErrorState
                title="Invalid Account"
                description="Account identifier is missing."
            />
        );

    }

    return (
        <AccountDetailsWorkspace
            key={`${credentialId ?? "local"}:${accountId}`}
            accountId={accountId}
            credentialId={credentialId}
        />
    );

}


function AccountDetailsWorkspace({
    accountId,
    credentialId,
}: {
    accountId: string;
    credentialId: number | null;
}) {

    const navigate = useNavigate();

    const [
        searchParams,
        setSearchParams,
    ] = useSearchParams();

    const [editOpen, setEditOpen] =
        useState(false);

    const timeZone = useAppSelector(
        selectAivenDisplayTimeZone,
    );


    const localQuery = useGetAivenAccountsQuery(
        undefined,
        {
            skip: credentialId !== null,
        },
    );


    const liveQuery = useGetAivenAccountQuery(

        credentialId === null
            ? skipToken
            : {
                credentialId,
                accountId,
            },

    );


    const query =
        credentialId === null
            ? localQuery
            : liveQuery;


    const account: AivenAccount | undefined =

        credentialId === null

            ? localQuery.currentData?.find(
                (item: AivenAccount) =>
                    item.accountId === accountId,
            )

            : liveQuery.currentData;


    const requestedTab =
        searchParams.get("tab");

    const activeTab =

        requestedTab === "access" ||
        requestedTab === "authentication"

            ? requestedTab

            : "overview";


    function handleTabChange(value: string) {

        setSearchParams(
            (previous) => {

                const next =
                    new URLSearchParams(previous);

                next.set("tab", value);

                return next;

            },
            {
                replace: true,
            },
        );

    }


    return (
        <div className="space-y-4">

            <AppPageHeader
                title={
                    account?.accountName ??
                    "Account Details"
                }
                subtitle="Manage Aiven account"
                icon={<Users className="size-5" />}
                breadcrumb={

                    <Link
                        to={AIVEN_PATHS.ACCOUNTS}
                        className="flex items-center gap-2"
                    >
                        <ArrowLeft className="size-3" />

                        Aiven / Accounts

                    </Link>

                }
                badge={
                    account && (

                        <AppStatusBadge
                            label={
                                account.enabled
                                    ? "Enabled"
                                    : "Disabled"
                            }
                            tone={
                                account.enabled
                                    ? "success"
                                    : "neutral"
                            }
                        />

                    )
                }
                actions={

                    <>

                        <AivenCredentialSelector />

                        {account && (

                            <>

                                <Button
                                    variant="outline"
                                    disabled={
                                        credentialId === null
                                    }
                                    onClick={() =>
                                        setEditOpen(true)
                                    }
                                >
                                    <Pencil className="size-4" />

                                    Edit

                                </Button>

                                <AccountActions
                                    account={account}
                                    credentialId={credentialId}
                                    showDetails={false}
                                    onEdit={() =>
                                        setEditOpen(true)
                                    }
                                    onDeleted={() =>
                                        navigate(
                                            AIVEN_PATHS.ACCOUNTS,
                                        )
                                    }
                                />

                            </>

                        )}

                    </>

                }
            />


            {(query.isLoading || query.isFetching) &&
                !account && (

                    <AppLoadingState
                        title="Loading account..."
                    />

                )}


            {query.isError && !account && (

                <AppErrorState
                    title={
                        normalizeAivenError(
                            query.error,
                        ).title
                    }
                    description={
                        normalizeAivenError(
                            query.error,
                        ).message
                    }
                    onRetry={() => query.refetch()}
                />

            )}


            {!account &&
                !query.isLoading &&
                !query.isFetching &&
                !query.isError && (

                    <AppEmptyState
                        title="Account not found"
                        description="Select an appropriate credential or synchronize your accounts."
                    />

                )}


            {account && (

                <>

                    {query.isError && (

                        <p
                            role="alert"
                            className="text-sm text-destructive"
                        >
                            {
                                normalizeAivenError(
                                    query.error,
                                ).message
                            }
                        </p>

                    )}


                    <AppResourceTabs
                        value={activeTab}
                        onValueChange={handleTabChange}
                        tabs={[

                            {
                                value: "overview",
                                label: "Overview",
                                icon: Info,
                                content: (

                                    <div className="grid gap-4 xl:grid-cols-2">

                                        <AppSectionCard
                                            title="Account Information"
                                        >

                                            <AppKeyValueTable
                                                items={[

                                                    {
                                                        id: "accountId",
                                                        label: "Account ID",
                                                        value: account.accountId,
                                                        copyValue: account.accountId,
                                                        monospace: true,
                                                    },

                                                    {
                                                        id: "name",
                                                        label: "Account Name",
                                                        value: account.accountName,
                                                    },

                                                    {
                                                        id: "organization",
                                                        label: "Organization ID",
                                                        value: account.organizationId,
                                                        copyValue:
                                                            account.organizationId ??
                                                            undefined,
                                                    },

                                                    {
                                                        id: "parent",
                                                        label: "Parent Account",
                                                        value: account.parentAccountId,
                                                    },

                                                    {
                                                        id: "root",
                                                        label: "Root Account",
                                                        value: account.rootAccountId,
                                                    },

                                                    {
                                                        id: "tenant",
                                                        label: "Tenant ID",
                                                        value: account.tenantId,
                                                    },

                                                    {
                                                        id: "owner",
                                                        label: "Owner Team",
                                                        value: account.accountOwnerTeamId,
                                                    },

                                                    {
                                                        id: "billing",
                                                        label: "Billing Group",
                                                        value: account.primaryBillingGroupId,
                                                    },

                                                ]}
                                            />

                                        </AppSectionCard>


                                        <AppSectionCard
                                            title="Activity"
                                        >

                                            <AppKeyValueTable
                                                items={[

                                                    {
                                                        id: "created",
                                                        label: "Account Created",
                                                        value: formatAivenDateTime(
                                                            account.accountCreatedAt,
                                                            timeZone,
                                                        ),
                                                    },

                                                    {
                                                        id: "updated",
                                                        label: "Account Updated",
                                                        value: formatAivenDateTime(
                                                            account.accountUpdatedAt,
                                                            timeZone,
                                                        ),
                                                    },

                                                    {
                                                        id: "synced",
                                                        label: "Last Synced",
                                                        value: formatAivenDateTime(
                                                            account.syncedAt,
                                                            timeZone,
                                                        ),
                                                    },

                                                    {
                                                        id: "localCreated",
                                                        label: "Local Created",
                                                        value: formatAivenDateTime(
                                                            account.createdAt,
                                                            timeZone,
                                                        ),
                                                    },

                                                ]}
                                            />

                                        </AppSectionCard>

                                    </div>

                                ),
                            },

                            {
                                value: "authentication",
                                label: "Authentication",
                                icon: KeyRound,
                                content: (

                                    activeTab === "authentication"

                                        ? <AuthenticationTab
                                            credentialId={credentialId}
                                            accountId={accountId}
                                        />

                                        : null

                                ),
                            },

                            {
                                value: "access",
                                label: "Access",
                                icon: ShieldCheck,
                                content: (

                                    activeTab === "access"

                                        ? <AccountAccessTable
                                            accountId={accountId}
                                        />

                                        : null

                                ),
                            },

                        ]}
                    />


                    {credentialId !== null && (

                        <AccountDialog
                            open={editOpen}
                            credentialId={credentialId}
                            account={account}
                            onClose={() =>
                                setEditOpen(false)
                            }
                        />

                    )}

                </>

            )}

        </div>
    );

}