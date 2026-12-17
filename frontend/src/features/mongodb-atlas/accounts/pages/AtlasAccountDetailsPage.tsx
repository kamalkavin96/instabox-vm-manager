import { useState } from "react";

import {
    useParams,
    useSearchParams,
} from "react-router-dom";

import {
    LayoutDashboard,
    Building2,
    FolderTree,
    Server,
    Settings,
    SlidersHorizontal,
} from "lucide-react";

import {
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent,
} from "@/components/ui/tabs";

import { Skeleton } from "@/components/ui/skeleton";

import AtlasBreadcrumb from "../../common/components/AtlasBreadcrumb";
import AtlasErrorState from "../../common/components/AtlasErrorState";

import { ATLAS_ROUTES } from "../../common/constants/atlas.routes";

import AtlasAccountDetailsHeader from "../components/AtlasAccountDetailsHeader";
import EditAtlasAccountDialog from "../components/EditAtlasAccountDialog";
import UpdateAtlasCredentialsDialog from "../components/UpdateAtlasCredentialsDialog";
import DeleteAtlasAccountDialog from "../components/DeleteAtlasAccountDialog";

import AtlasAccountOverviewTab from "../tabs/AtlasAccountOverviewTab";
import AtlasAccountOrganizationsTab from "../tabs/AtlasAccountOrganizationsTab";
import AtlasAccountProjectsTab from "../tabs/AtlasAccountProjectsTab";
import AtlasAccountClustersTab from "../tabs/AtlasAccountClustersTab";
import AtlasAccountConfigurationTab from "../tabs/AtlasAccountConfigurationTab";
import AtlasAccountManagementTab from "../tabs/AtlasAccountManagementTab";

import {
    useAtlasAccountDetails,
} from "../hooks/useAtlasAccountDetails";

const ACCOUNT_TABS = [
    { value: "overview", label: "Overview", icon: LayoutDashboard },
    { value: "organizations", label: "Organizations", icon: Building2 },
    { value: "projects", label: "Projects", icon: FolderTree },
    { value: "clusters", label: "Clusters", icon: Server },
    { value: "configuration", label: "Configuration", icon: Settings },
    { value: "management", label: "Management", icon: SlidersHorizontal },
] as const;

function AccountDetailsSkeleton() {

    return (
        <div className="space-y-6">

            <Skeleton className="h-5 w-64" />

            <Skeleton className="h-24 w-full" />

            <Skeleton className="h-10 w-full" />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                {Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton
                        key={index}
                        className="h-28 w-full"
                    />
                ))}

            </div>

            <div className="grid gap-4 lg:grid-cols-2">

                <Skeleton className="h-72 w-full" />

                <Skeleton className="h-72 w-full" />

            </div>

        </div>
    );
}

function AccountDetailsContent({
    accountId,
}: {
    accountId: string;
}) {

    const state = useAtlasAccountDetails(accountId);

    const [searchParams, setSearchParams] = useSearchParams();

    const [editOpen, setEditOpen] = useState(false);

    const [credentialsOpen, setCredentialsOpen] = useState(false);

    const [deleteOpen, setDeleteOpen] = useState(false);

    const requestedTab = searchParams.get("tab");

    const activeTab = ACCOUNT_TABS.some(
        tab => tab.value === requestedTab,
    )
        ? requestedTab!
        : "overview";

    const handleTabChange = (value: string) => {

        setSearchParams(previous => {

            const next = new URLSearchParams(previous);

            if (value === "overview") {
                next.delete("tab");
            } else {
                next.set("tab", value);
            }

            return next;

        }, { replace: true });
    };

    if (
        state.accountQuery.isLoading
        || (
            state.accountQuery.isFetching
            && !state.account
        )
    ) {
        return <AccountDetailsSkeleton />;
    }

    if (state.accountQuery.isError || !state.account) {

        return (
            <AtlasErrorState
                title="Unable to load Atlas account"
                error={state.accountQuery.error}
                isRetrying={state.accountQuery.isFetching}
                onRetry={() => void state.accountQuery.refetch()}
            />
        );
    }

    const account = state.account;

    const openEdit = () => {
        state.clearEditError();
        setEditOpen(true);
    };

    const openCredentials = () => {
        state.clearCredentialsError();
        setCredentialsOpen(true);
    };

    const openDelete = () => {
        state.clearDeleteError();
        setDeleteOpen(true);
    };

    return (
        <div className="min-w-0 space-y-6">

            <AtlasBreadcrumb
                items={[
                    {
                        label: "Accounts",
                        path: ATLAS_ROUTES.ACCOUNTS,
                    },
                    {
                        label: account.accountName,
                    },
                ]}
            />

            <AtlasAccountDetailsHeader
                account={account}
                isRefreshing={state.isRefreshing}
                isSyncing={state.isSyncing}
                isBusy={state.isBusy}
                onRefresh={state.handleRefresh}
                onSync={state.handleSync}
            />

            <Tabs
                value={activeTab}
                onValueChange={handleTabChange}
                className="space-y-6"
            >

                <div className="overflow-x-auto">

                    <TabsList className="h-auto min-w-max justify-start">

                        {ACCOUNT_TABS.map(tab => {

                            const Icon = tab.icon;

                            return (
                                <TabsTrigger
                                    key={tab.value}
                                    value={tab.value}
                                    className="gap-2 px-4 py-2"
                                >

                                    <Icon className="size-4" />

                                    {tab.label}

                                </TabsTrigger>
                            );
                        })}

                    </TabsList>

                </div>

                <TabsContent value="overview">

                    {state.summaryQuery.isError && (
                        <div className="mb-4">

                            <AtlasErrorState
                                title="Account statistics unavailable"
                                error={state.summaryQuery.error}
                                isRetrying={state.summaryQuery.isFetching}
                                onRetry={() =>
                                    void state.summaryQuery.refetch()
                                }
                            />

                        </div>
                    )}

                    <AtlasAccountOverviewTab
                        account={account}
                        summary={
                            state.summaryQuery.isError
                                ? undefined
                                : state.summary
                        }
                        isLoading={
                            state.summaryQuery.isLoading
                            || (
                                state.summaryQuery.isFetching
                                && !state.summary
                            )
                        }
                    />

                </TabsContent>

                <TabsContent value="organizations">

                    <AtlasAccountOrganizationsTab
                        accountId={account.id}
                    />

                </TabsContent>

                <TabsContent value="projects">

                    <AtlasAccountProjectsTab
                        accountId={account.id}
                    />

                </TabsContent>

                <TabsContent value="clusters">

                    <AtlasAccountClustersTab
                        accountId={account.id}
                    />

                </TabsContent>

                <TabsContent value="configuration">

                    <AtlasAccountConfigurationTab
                        account={account}
                        validationResult={state.validationResult}
                        isBusy={state.isBusy}
                        isValidating={state.isValidating}
                        onEdit={openEdit}
                        onUpdateCredentials={openCredentials}
                        onValidate={state.handleValidate}
                    />

                </TabsContent>

                <TabsContent value="management">

                    <AtlasAccountManagementTab
                        account={account}
                        isBusy={state.isBusy}
                        isSyncing={state.isSyncing}
                        isToggling={state.isToggling}
                        onSync={state.handleSync}
                        onToggleEnabled={state.handleToggleEnabled}
                        onDelete={openDelete}
                    />

                </TabsContent>

            </Tabs>

            <EditAtlasAccountDialog
                open={editOpen}
                account={account}
                isSaving={state.isUpdating}
                error={state.editError}
                onOpenChange={setEditOpen}
                onSave={state.handleUpdateAccount}
            />

            <UpdateAtlasCredentialsDialog
                open={credentialsOpen}
                account={account}
                isSaving={state.isUpdatingCredentials}
                error={state.credentialsError}
                onOpenChange={setCredentialsOpen}
                onSave={state.handleUpdateCredentials}
            />

            <DeleteAtlasAccountDialog
                open={deleteOpen}
                account={account}
                isDeleting={state.isDeleting}
                error={state.deleteError}
                onOpenChange={open => {
                    if (!state.isDeleting) {
                        setDeleteOpen(open);
                    }
                }}
                onConfirm={state.handleDelete}
            />

        </div>
    );
}

export default function AtlasAccountDetailsPage() {

    const { accountId } = useParams<{
        accountId: string;
    }>();

    if (!accountId?.trim()) {

        return (
            <AtlasErrorState
                title="Invalid Atlas Account"
                description="An account identifier is required."
            />
        );
    }

    return (
        <AccountDetailsContent
            key={accountId}
            accountId={accountId}
        />
    );
}
