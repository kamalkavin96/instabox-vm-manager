import { useState } from "react";

import {
    Link,
    useParams,
    useSearchParams,
} from "react-router-dom";

import {
    ArrowLeft,
    UserRound,
    RefreshCw,
    LayoutDashboard,
    Building2,
    FolderTree,
    Server,
    Settings,
    SlidersHorizontal,
    AlertCircle,
} from "lucide-react";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";

import {
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent,
} from "@/components/ui/tabs";

import { Skeleton } from "@/components/ui/skeleton";

import {
    Alert,
    AlertTitle,
    AlertDescription,
} from "@/components/ui/alert";

import AtlasErrorState
    from "../../common/components/AtlasErrorState";

import {
    ATLAS_ROUTES,
} from "../../common/constants/atlas.routes";

import {
    getAtlasErrorMessage,
} from "../../common/utils/atlasError.utils";

import EditAtlasAccountDialog
    from "../components/EditAtlasAccountDialog";

import UpdateAtlasCredentialsDialog
    from "../components/UpdateAtlasCredentialsDialog";

import DeleteAtlasAccountDialog
    from "../components/DeleteAtlasAccountDialog";

import AtlasAccountOverviewTab
    from "../tabs/AtlasAccountOverviewTab";

import AtlasAccountOrganizationsTab
    from "../tabs/AtlasAccountOrganizationsTab";

import AtlasAccountProjectsTab
    from "../tabs/AtlasAccountProjectsTab";

import AtlasAccountClustersTab
    from "../tabs/AtlasAccountClustersTab";

import AtlasAccountConfigurationTab
    from "../tabs/AtlasAccountConfigurationTab";

import AtlasAccountManagementTab
    from "../tabs/AtlasAccountManagementTab";

import {
    useAtlasAccountDetails,
} from "../hooks/useAtlasAccountDetails";

import type {
    AtlasAccountResponse,
} from "../types/atlasAccount.types";


// =============================================================
// ACCOUNT TABS
// =============================================================

const ACCOUNT_TABS = [

    {
        value: "overview",
        label: "Overview",
        icon: LayoutDashboard,
    },

    {
        value: "organizations",
        label: "Organizations",
        icon: Building2,
    },

    {
        value: "projects",
        label: "Projects",
        icon: FolderTree,
    },

    {
        value: "clusters",
        label: "Clusters",
        icon: Server,
    },

    {
        value: "configuration",
        label: "Configuration",
        icon: Settings,
    },

    {
        value: "management",
        label: "Management",
        icon: SlidersHorizontal,
    },

] as const;


type AccountTab =
    typeof ACCOUNT_TABS[number]["value"];


// =============================================================
// ACCOUNT STATUS
// =============================================================

function AccountStatus({
    account,
}: {
    account: AtlasAccountResponse;
}) {

    const status = account.enabled
        ? account.status
        : "DISABLED";


    const active = status === "ACTIVE";

    const pending = status === "PENDING";

    const failed = [

        "INVALID_CREDENTIALS",
        "ACCESS_DENIED",
        "ERROR",

    ].includes(status);


    const badgeClassName =

        active

            ? "bg-green-500/10 text-green-700 dark:text-green-400"

            : failed

                ? "bg-red-500/10 text-red-700 dark:text-red-400"

                : pending

                    ? "bg-amber-500/10 text-amber-700 dark:text-amber-400"

                    : "bg-muted text-muted-foreground";


    const dotClassName =

        active

            ? "bg-green-600 dark:bg-green-400"

            : failed

                ? "bg-red-600 dark:bg-red-400"

                : pending

                    ? "bg-amber-600 dark:bg-amber-400"

                    : "bg-muted-foreground";


    return (

        <span className={`
            inline-flex items-center gap-1.5
            whitespace-nowrap rounded px-2 py-0.5
            text-[11px] font-semibold uppercase
            ${badgeClassName}
        `}>

            <span className={`
                size-1.5 rounded-full
                ${dotClassName}
            `} />

            {status?.replaceAll("_", " ") || "Unknown"}

        </span>

    );

}


// =============================================================
// ACCOUNT DETAILS SKELETON
// =============================================================

function AccountDetailsSkeleton() {

    return (

        <div className="space-y-4">


            {/* PAGE HEADER */}

            <div className="
                flex flex-wrap items-center
                justify-between gap-3
            ">

                <div className="flex items-center gap-3">

                    <Skeleton className="size-10 rounded-md" />

                    <div className="space-y-2">

                        <Skeleton className="h-3 w-48" />

                        <Skeleton className="h-6 w-56" />

                    </div>

                </div>


                <div className="flex items-center gap-2">

                    <Skeleton className="h-8 w-20" />

                    <Skeleton className="h-8 w-24" />

                    <Skeleton className="h-8 w-20" />

                </div>

            </div>


            {/* TABS */}

            <div className="
                flex items-center gap-4
                overflow-hidden border-b pb-2
            ">

                {ACCOUNT_TABS.map(tab => (

                    <Skeleton

                        key={tab.value}

                        className="h-7 w-28 shrink-0"

                    />

                ))}

            </div>


            {/* STATISTICS */}

            <div className="
                grid grid-cols-1 gap-3
                sm:grid-cols-2 xl:grid-cols-4
            ">

                {Array.from({ length: 4 }).map((_, index) => (

                    <div

                        key={index}

                        className="
                            flex items-center gap-3
                            rounded-lg border
                            bg-card px-4 py-3
                        "

                    >

                        <Skeleton className="size-10 rounded-md" />

                        <div className="space-y-2">

                            <Skeleton className="h-3 w-24" />

                            <Skeleton className="h-7 w-12" />

                        </div>

                    </div>

                ))}

            </div>


            {/* DETAILS */}

            <div className="grid gap-3 lg:grid-cols-2">

                {Array.from({ length: 2 }).map((_, index) => (

                    <div

                        key={index}

                        className="
                            space-y-4 rounded-lg
                            border bg-card p-4
                        "

                    >

                        <Skeleton className="h-5 w-40" />

                        {Array.from({ length: 5 }).map(
                            (_, rowIndex) => (

                                <div

                                    key={rowIndex}

                                    className="
                                        flex items-center
                                        justify-between gap-4
                                    "

                                >

                                    <Skeleton className="h-4 w-28" />

                                    <Skeleton className="h-4 w-36" />

                                </div>

                            ),
                        )}

                    </div>

                ))}

            </div>

        </div>

    );

}


// =============================================================
// ACCOUNT DETAILS CONTENT
// =============================================================

function AccountDetailsContent({
    accountId,
}: {
    accountId: string;
}) {

    // =========================================================
    // PAGE STATE
    // =========================================================

    const state = useAtlasAccountDetails(accountId);

    const [searchParams, setSearchParams] = useSearchParams();

    const [editOpen, setEditOpen] = useState(false);

    const [credentialsOpen, setCredentialsOpen] = useState(false);

    const [deleteOpen, setDeleteOpen] = useState(false);


    // =========================================================
    // ACTIVE TAB
    // =========================================================

    const requestedTab = searchParams.get("tab");

    const activeTab: AccountTab =

        ACCOUNT_TABS.find(
            tab => tab.value === requestedTab,
        )?.value ?? "overview";


    function handleTabChange(value: string) {

        if (!ACCOUNT_TABS.some(tab => tab.value === value)) {
            return;
        }

        setSearchParams(previous => {

            const next = new URLSearchParams(previous);

            if (value === "overview") {

                next.delete("tab");

            } else {

                next.set("tab", value);

            }

            return next;

        }, {
            replace: true,
        });

    }


    // =========================================================
    // LOADING STATE
    // =========================================================

    if (

        state.accountQuery.isLoading

        || (

            state.accountQuery.isFetching

            && !state.account

        )

    ) {

        return <AccountDetailsSkeleton />;

    }


    // =========================================================
    // ERROR STATE
    // =========================================================

    if (state.accountQuery.isError || !state.account) {

        return (

            <div className="space-y-4">

                <AppPageHeader

                    title="Account Details"

                    breadcrumb="MongoDB Atlas / Accounts"

                    icon={<UserRound className="size-5" />}

                    actions={

                        <Button
                            asChild
                            variant="outline"
                            size="sm"
                        >

                            <Link to={ATLAS_ROUTES.ACCOUNTS}>

                                <ArrowLeft className="size-4" />

                                Back

                            </Link>

                        </Button>

                    }

                />


                <AtlasErrorState

                    title="Unable to load Atlas account"

                    error={state.accountQuery.error}

                    isRetrying={state.accountQuery.isFetching}

                    onRetry={() =>
                        void state.accountQuery.refetch()
                    }

                />

            </div>

        );

    }


    const account = state.account;


    // =========================================================
    // OPERATION STATES
    // =========================================================

    const isDialogOpen =

        editOpen

        || credentialsOpen

        || deleteOpen;


    const actionsDisabled =

        state.isBusy

        || isDialogOpen;


    const isSyncDisabled =

        actionsDisabled

        || state.isRefreshing

        || state.isSyncing

        || !account.enabled

        || account.syncStatus === "SYNCING";


    const isRefreshDisabled =

        actionsDisabled

        || state.isRefreshing;


    const isSummaryLoading =

        state.summaryQuery.isLoading

        || (

            state.summaryQuery.isFetching

            && !state.summary

        );


    // =========================================================
    // DIALOG ACTIONS
    // =========================================================

    function openEdit() {

        if (actionsDisabled) return;

        state.clearEditError();

        setEditOpen(true);

    }


    function openCredentials() {

        if (actionsDisabled) return;

        state.clearCredentialsError();

        setCredentialsOpen(true);

    }


    function openDelete() {

        if (actionsDisabled) return;

        state.clearDeleteError();

        setDeleteOpen(true);

    }


    // =========================================================
    // PAGE RENDER
    // =========================================================

    return (

        <div className="min-w-0 space-y-4">


            {/* ============================================= */}
            {/* PAGE HEADER                                   */}
            {/* ============================================= */}

            <AppPageHeader

                title={account.accountName || "Account Details"}

                breadcrumb="MongoDB Atlas / Accounts / Details"

                icon={<UserRound className="size-5" />}

                actions={

                    <div className="flex flex-wrap items-center gap-2">


                        <AccountStatus account={account} />


                        {/* BACK */}

                        <Button

                            asChild

                            variant="outline"

                            size="sm"

                        >

                            <Link to={ATLAS_ROUTES.ACCOUNTS}>

                                <ArrowLeft className="size-4" />

                                Back

                            </Link>

                        </Button>


                        {/* REFRESH */}

                        <Button

                            variant="outline"

                            size="sm"

                            disabled={isRefreshDisabled}

                            onClick={() => {

                                if (!isRefreshDisabled) {

                                    void state.handleRefresh();

                                }

                            }}

                        >

                            <RefreshCw className={`
                                size-4
                                ${state.isRefreshing
                                    ? "animate-spin"
                                    : ""}
                            `} />

                            {state.isRefreshing
                                ? "Refreshing..."
                                : "Refresh"}

                        </Button>


                        {/* SYNCHRONIZE */}

                        <Button

                            variant="outline"

                            size="sm"

                            disabled={isSyncDisabled}

                            onClick={() => {

                                if (!isSyncDisabled) {

                                    void state.handleSync();

                                }

                            }}

                        >

                            <RefreshCw className={`
                                size-4
                                ${state.isSyncing
                                    ? "animate-spin"
                                    : ""}
                            `} />

                            {state.isSyncing
                                ? "Synchronizing..."
                                : "Sync"}

                        </Button>

                    </div>

                }

            />


            {/* ============================================= */}
            {/* ACCOUNT WORKSPACE TABS                        */}
            {/* ============================================= */}

            <Tabs

                value={activeTab}

                onValueChange={handleTabChange}

                className="min-w-0 gap-0"

            >


                {/* TAB NAVIGATION */}

                <div className="
                    w-full overflow-x-auto
                    border-b border-border
                ">

                    <TabsList className="
                        flex h-auto min-w-max
                        justify-start gap-1
                        rounded-none bg-transparent p-0
                    ">

                        {ACCOUNT_TABS.map(tab => {

                            const Icon = tab.icon;

                            return (

                                <TabsTrigger

                                    key={tab.value}

                                    value={tab.value}

                                    className="
                                        relative flex-none
                                        gap-2 whitespace-nowrap
                                        rounded-none border-0
                                        border-b-2 border-transparent
                                        bg-transparent px-4 py-2.5
                                        text-sm font-medium
                                        text-muted-foreground
                                        shadow-none
                                        transition-colors

                                        hover:text-foreground

                                        data-[state=active]:border-b-primary
                                        data-[state=active]:bg-transparent
                                        data-[state=active]:text-primary
                                        data-[state=active]:shadow-none

                                        dark:data-[state=active]:bg-transparent
                                        dark:data-[state=active]:border-transparent
                                        dark:data-[state=active]:border-b-primary
                                    "

                                >

                                    <Icon className="size-4" />

                                    {tab.label}

                                </TabsTrigger>

                            );

                        })}

                    </TabsList>

                </div>


                {/* ========================================= */}
                {/* OVERVIEW                                  */}
                {/* ========================================= */}

                <TabsContent

                    value="overview"

                    className="mt-4 min-w-0 space-y-4"

                >

                    {state.summaryQuery.isError && (

                        <Alert variant="destructive">

                            <AlertCircle className="size-4" />

                            <AlertTitle>

                                Account statistics unavailable

                            </AlertTitle>

                            <AlertDescription>

                                <div className="
                                    flex flex-wrap items-center
                                    justify-between gap-3
                                ">

                                    <span>

                                        {getAtlasErrorMessage(
                                            state.summaryQuery.error,
                                            "Unable to load account statistics.",
                                        )}

                                    </span>


                                    <Button

                                        variant="outline"

                                        size="sm"

                                        disabled={
                                            state.summaryQuery.isFetching
                                        }

                                        onClick={() =>
                                            void state.summaryQuery.refetch()
                                        }

                                    >

                                        <RefreshCw className={`
                                            size-3.5
                                            ${state.summaryQuery.isFetching
                                                ? "animate-spin"
                                                : ""}
                                        `} />

                                        Retry

                                    </Button>

                                </div>

                            </AlertDescription>

                        </Alert>

                    )}


                    <AtlasAccountOverviewTab

                        account={account}

                        summary={
                            state.summaryQuery.isError
                                ? undefined
                                : state.summary
                        }

                        isLoading={isSummaryLoading}

                    />

                </TabsContent>


                {/* ========================================= */}
                {/* ORGANIZATIONS                             */}
                {/* ========================================= */}

                <TabsContent

                    value="organizations"

                    className="mt-4 min-w-0 space-y-4"

                >

                    <AtlasAccountOrganizationsTab

                        accountId={account.id}

                    />

                </TabsContent>


                {/* ========================================= */}
                {/* PROJECTS                                  */}
                {/* ========================================= */}

                <TabsContent

                    value="projects"

                    className="mt-4 min-w-0 space-y-4"

                >

                    <AtlasAccountProjectsTab

                        accountId={account.id}

                    />

                </TabsContent>


                {/* ========================================= */}
                {/* CLUSTERS                                  */}
                {/* ========================================= */}

                <TabsContent

                    value="clusters"

                    className="mt-4 min-w-0 space-y-4"

                >

                    <AtlasAccountClustersTab

                        accountId={account.id}

                    />

                </TabsContent>


                {/* ========================================= */}
                {/* CONFIGURATION                             */}
                {/* ========================================= */}

                <TabsContent

                    value="configuration"

                    className="mt-4 min-w-0 space-y-4"

                >

                    <AtlasAccountConfigurationTab

                        account={account}

                        validationResult={state.validationResult}

                        isBusy={actionsDisabled}

                        isValidating={state.isValidating}

                        onEdit={openEdit}

                        onUpdateCredentials={openCredentials}

                        onValidate={state.handleValidate}

                    />

                </TabsContent>


                {/* ========================================= */}
                {/* MANAGEMENT                                */}
                {/* ========================================= */}

                <TabsContent

                    value="management"

                    className="mt-4 min-w-0 space-y-4"

                >

                    <AtlasAccountManagementTab

                        account={account}

                        isBusy={actionsDisabled}

                        isSyncing={state.isSyncing}

                        isToggling={state.isToggling}

                        onSync={state.handleSync}

                        onToggleEnabled={state.handleToggleEnabled}

                        onDelete={openDelete}

                    />

                </TabsContent>

            </Tabs>


            {/* ============================================= */}
            {/* EDIT ACCOUNT DIALOG                           */}
            {/* ============================================= */}

            <EditAtlasAccountDialog

                open={editOpen}

                account={account}

                isSaving={state.isUpdating}

                error={state.editError}

                onOpenChange={open => {

                    if (!state.isUpdating) {

                        setEditOpen(open);

                    }

                }}

                onSave={state.handleUpdateAccount}

            />


            {/* ============================================= */}
            {/* UPDATE CREDENTIALS DIALOG                     */}
            {/* ============================================= */}

            <UpdateAtlasCredentialsDialog

                open={credentialsOpen}

                account={account}

                isSaving={state.isUpdatingCredentials}

                error={state.credentialsError}

                onOpenChange={open => {

                    if (!state.isUpdatingCredentials) {

                        setCredentialsOpen(open);

                    }

                }}

                onSave={state.handleUpdateCredentials}

            />


            {/* ============================================= */}
            {/* DELETE ACCOUNT DIALOG                         */}
            {/* ============================================= */}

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


// =============================================================
// ACCOUNT DETAILS PAGE
// =============================================================

export default function AtlasAccountDetailsPage() {

    const { accountId } = useParams<{
        accountId: string;
    }>();


    if (!accountId?.trim()) {

        return (

            <div className="space-y-4">

                <AppPageHeader

                    title="Account Details"

                    breadcrumb="MongoDB Atlas / Accounts"

                    icon={<UserRound className="size-5" />}

                    actions={

                        <Button

                            asChild

                            variant="outline"

                            size="sm"

                        >

                            <Link to={ATLAS_ROUTES.ACCOUNTS}>

                                <ArrowLeft className="size-4" />

                                Back

                            </Link>

                        </Button>

                    }

                />


                <AtlasErrorState

                    title="Invalid Atlas Account"

                    description="An account identifier is required."

                />

            </div>

        );

    }


    return (

        <AccountDetailsContent

            key={accountId}

            accountId={accountId}

        />

    );

}