import { useRef, useState } from "react";

import {
    UserRound,
    ArrowLeft,
    RefreshCw,
    KeyRound,
    Trash2,
    LayoutDashboard,
    Building2,
    FolderKanban,
    Server,
    CircleAlert,
    type LucideIcon,
} from "lucide-react";

import {
    Link,
    useNavigate,
    useParams,
} from "react-router-dom";

import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";

import {
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent,
} from "@/components/ui/tabs";

import {
    AIVEN_PATHS,
} from "../../constants/aiven.paths";

import {
    useGetAivenAccountQuery,
    useSyncAivenAccountMutation,
} from "../services/aivenAccountApi";

import type {
    AivenAccountDetailsTab,
} from "../types/aivenAccount.types";

import {
    AccountOverview,
} from "../components/AccountOverview";

import {
    AccountResourceTab,
} from "../components/AccountResourceTab";

import {
    UpdateAccountTokenDialog,
} from "../components/UpdateAccountTokenDialog";

import {
    DeleteAccountDialog,
} from "../components/DeleteAccountDialog";


// =============================================================
// TAB CONFIGURATION
// =============================================================

interface AccountTab {

    value: AivenAccountDetailsTab;

    label: string;

    icon: LucideIcon;

}


const ACCOUNT_TABS: AccountTab[] = [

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
        icon: FolderKanban,
    },

    {
        value: "services",
        label: "Services",
        icon: Server,
    },

];


// =============================================================
// ERROR HANDLING
// =============================================================

function getErrorMessage(error: unknown): string {

    if (error instanceof Error) {

        return error.message;

    }

    if (typeof error === "object" && error !== null) {

        const response = error as {
            status?: string | number;
            error?: string;
            data?: {
                message?: string;
            };
        };

        if (typeof response.data?.message === "string") {

            return response.data.message;

        }

        if (response.status === "FETCH_ERROR") {

            return "Unable to connect to the backend";

        }

        if (typeof response.error === "string") {

            return response.error;

        }

    }

    return "Something went wrong. Please try again.";

}


// =============================================================
// LOADING STATE
// =============================================================

function AccountDetailsLoading() {

    return (

        <div className="space-y-4">

            <div className="h-10 w-full animate-pulse rounded-md bg-muted" />

            <div className="
                grid grid-cols-1 gap-4
                xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]
            ">

                <div className="h-96 animate-pulse rounded-lg border bg-muted/50" />

                <div className="space-y-4">

                    <div className="h-36 animate-pulse rounded-lg border bg-muted/50" />

                    <div className="h-52 animate-pulse rounded-lg border bg-muted/50" />

                </div>

            </div>

        </div>

    );

}


// =============================================================
// ACCOUNT DETAILS PAGE
// =============================================================

export default function AccountDetailsPage() {

    const navigate = useNavigate();

    const { userId } = useParams<{
        userId: string;
    }>();


    const [activeTab, setActiveTab] =
        useState<AivenAccountDetailsTab>("overview");


    const [tokenDialogOpen, setTokenDialogOpen] =
        useState(false);


    const [deleteDialogOpen, setDeleteDialogOpen] =
        useState(false);


    const syncing = useRef(false);


    // =========================================================
    // ACCOUNT DETAILS QUERY
    // =========================================================

    const {
        currentData: account,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetAivenAccountQuery(

        userId ?? "",

        {
            skip: !userId,
        },

    );


    // =========================================================
    // ACCOUNT SYNCHRONIZATION
    // =========================================================

    const [
        syncAccount,
        { isLoading: isSyncing },
    ] = useSyncAivenAccountMutation();


    const busy =
        isSyncing
        || tokenDialogOpen
        || deleteDialogOpen;


    async function handleSync() {

        if (!userId || busy || syncing.current) return;

        syncing.current = true;

        try {

            const result =
                await syncAccount(userId).unwrap();


            if (result.status === "SUCCESS") {

                toast.success(
                    "Account synchronized successfully",
                    {
                        description:
                            `${result.resources.organizations} organizations, `
                            + `${result.resources.projects} projects and `
                            + `${result.resources.services} services processed.`,
                    },
                );

            } else {

                toast.error(
                    result.message
                    || "Account synchronization failed",
                );

            }

        } catch (error) {

            toast.error(getErrorMessage(error));

        } finally {

            syncing.current = false;

        }

    }


    // =========================================================
    // DELETE SUCCESS
    // =========================================================

    function handleDeleted() {

        setDeleteDialogOpen(false);

        navigate(AIVEN_PATHS.ACCOUNTS, {
            replace: true,
        });

    }


    const accountName =
        account?.realName
        || account?.email
        || "Account Details";


    // =========================================================
    // PAGE RENDER
    // =========================================================

    return (

        <div className="space-y-4">


            {/* ============================================= */}
            {/* PAGE HEADER                                   */}
            {/* ============================================= */}

            <AppPageHeader

                title={accountName}

                subtitle={
                    account?.email || undefined
                }

                breadcrumb="Aiven / Accounts / Details"

                icon={<UserRound className="size-5" />}

                metadata={

                    account ? (

                        <div className="flex items-center gap-2">

                            <span className={`
                                inline-flex items-center
                                gap-1.5 rounded px-2 py-0.5
                                text-[11px] font-semibold uppercase
                                ${account.state?.toLowerCase() === "active"
                                    ? "bg-green-500/10 text-green-700 dark:text-green-400"
                                    : "bg-muted text-muted-foreground"
                                }
                            `}>

                                {account.state || "Unknown"}

                            </span>


                            {isFetching && !isLoading && (

                                <span className="
                                    flex items-center gap-1
                                    text-xs text-muted-foreground
                                ">

                                    <RefreshCw className="size-3 animate-spin" />

                                    Refreshing

                                </span>

                            )}

                        </div>

                    ) : undefined

                }

                actions={

                    <div className="flex flex-wrap items-center gap-2">

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            asChild={!busy}
                        >

                            {busy ? (

                                <span className="flex items-center gap-2">

                                    <ArrowLeft className="size-4" />

                                    Back

                                </span>

                            ) : (

                                <Link to={AIVEN_PATHS.ACCOUNTS}>

                                    <ArrowLeft className="size-4" />

                                    Back

                                </Link>

                            )}

                        </Button>


                        {account && (

                            <>

                                {/* REFRESH */}

                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="size-8"
                                    aria-label="Refresh account"
                                    title="Refresh account"
                                    disabled={busy || isFetching}
                                    onClick={() => refetch()}
                                >

                                    <RefreshCw className={`
                                        size-3.5
                                        ${isFetching ? "animate-spin" : ""}
                                    `} />

                                </Button>


                                {/* UPDATE TOKEN */}

                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={busy || isError}
                                    onClick={() =>
                                        setTokenDialogOpen(true)
                                    }
                                >

                                    <KeyRound className="size-3.5" />

                                    Update Token

                                </Button>


                                {/* DELETE */}

                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="
                                        text-destructive
                                        hover:bg-destructive/10
                                        hover:text-destructive
                                    "
                                    disabled={busy || isError}
                                    onClick={() =>
                                        setDeleteDialogOpen(true)
                                    }
                                >

                                    <Trash2 className="size-3.5" />

                                    Delete

                                </Button>


                                {/* SYNC ACCOUNT */}

                                <Button
                                    size="sm"
                                    disabled={
                                        busy
                                        || isError
                                        || !account.tokenConfigured
                                    }
                                    onClick={handleSync}
                                >

                                    <RefreshCw className={`
                                        size-3.5
                                        ${isSyncing ? "animate-spin" : ""}
                                    `} />

                                    {isSyncing
                                        ? "Synchronizing..."
                                        : "Sync Account"}

                                </Button>

                            </>

                        )}

                    </div>

                }

            />


            {/* ============================================= */}
            {/* MISSING USER ID                               */}
            {/* ============================================= */}

            {!userId ? (

                <div className="rounded-lg border p-6">

                    <p className="text-sm text-destructive">

                        Account user ID is required.

                    </p>

                </div>

            ) : isLoading ? (

                <AccountDetailsLoading />

            ) : isError ? (

                /* ========================================= */
                /* ERROR STATE                               */
                /* ========================================= */

                <div className="
                    flex min-h-48 flex-col
                    items-center justify-center
                    gap-3 rounded-lg border bg-card p-6
                ">

                    <div className="
                        flex size-10 items-center justify-center
                        rounded-md bg-destructive/10
                    ">

                        <CircleAlert className="size-5 text-destructive" />

                    </div>


                    <div className="space-y-1 text-center">

                        <p className="text-sm font-semibold">

                            Unable to load account

                        </p>

                        <p className="text-xs text-muted-foreground">

                            {getErrorMessage(error)}

                        </p>

                    </div>


                    <Button
                        variant="outline"
                        size="sm"
                        disabled={isFetching}
                        onClick={() => refetch()}
                    >

                        <RefreshCw className={`
                            size-3.5
                            ${isFetching ? "animate-spin" : ""}
                        `} />

                        Retry

                    </Button>

                </div>

            ) : account ? (

                <>

                    {/* ===================================== */}
                    {/* ACCOUNT TABS                          */}
                    {/* ===================================== */}

                    <Tabs
                        value={activeTab}
                        onValueChange={(value) =>
                            setActiveTab(
                                value as AivenAccountDetailsTab,
                            )
                        }
                        className="space-y-4"
                    >

                        <div className="overflow-x-auto border-b">

                            <TabsList className="
                                h-auto w-max min-w-full
                                justify-start gap-4
                                rounded-none bg-transparent p-0
                            ">

                                {ACCOUNT_TABS.map((tab) => {

                                    const Icon = tab.icon;

                                    return (

                                        <TabsTrigger
                                            key={tab.value}
                                            value={tab.value}
                                            className="
                                                relative flex-none
                                                gap-2 rounded-none
                                                border-0 border-b-2
                                                border-transparent
                                                bg-transparent
                                                px-3 py-2.5
                                                text-sm font-medium
                                                text-muted-foreground
                                                shadow-none
                                                hover:text-foreground
                                                data-[state=active]:border-primary
                                                data-[state=active]:bg-transparent
                                                data-[state=active]:text-primary
                                                data-[state=active]:shadow-none
                                                dark:data-[state=active]:bg-transparent
                                            "
                                        >

                                            <Icon className="size-4" />

                                            {tab.label}

                                        </TabsTrigger>

                                    );

                                })}

                            </TabsList>

                        </div>


                        {/* OVERVIEW TAB */}

                        <TabsContent
                            value="overview"
                            className="mt-0"
                        >

                            <AccountOverview
                                account={account}
                                busy={busy}
                                onUpdateToken={() =>
                                    setTokenDialogOpen(true)
                                }
                            />

                        </TabsContent>


                        {/* ORGANIZATIONS TAB */}

                        <TabsContent
                            value="organizations"
                            className="mt-0"
                        >
                            <AccountResourceTab
                                resource="organizations"
                                userId={account.userId}
                            />
                        </TabsContent>


                        {/* PROJECTS TAB */}

                        <TabsContent
                            value="projects"
                            className="mt-0"
                        >

                            <AccountResourceTab
                                resource="projects"
                            />

                        </TabsContent>


                        {/* SERVICES TAB */}

                        <TabsContent
                            value="services"
                            className="mt-0"
                        >

                            <AccountResourceTab
                                resource="services"
                            />

                        </TabsContent>

                    </Tabs>


                    {/* ===================================== */}
                    {/* UPDATE TOKEN DIALOG                   */}
                    {/* ===================================== */}

                    <UpdateAccountTokenDialog
                        key={`token-${account.userId}`}
                        open={tokenDialogOpen}
                        account={account}
                        onClose={() =>
                            setTokenDialogOpen(false)
                        }
                    />


                    {/* ===================================== */}
                    {/* DELETE ACCOUNT DIALOG                 */}
                    {/* ===================================== */}

                    <DeleteAccountDialog
                        key={`delete-${account.userId}`}
                        open={deleteDialogOpen}
                        account={account}
                        onClose={() =>
                            setDeleteDialogOpen(false)
                        }
                        onDeleted={handleDeleted}
                    />

                </>

            ) : (

                <div className="rounded-lg border bg-card p-6">

                    <p className="text-sm text-muted-foreground">

                        Account not found.

                    </p>

                </div>

            )}

        </div>

    );

}