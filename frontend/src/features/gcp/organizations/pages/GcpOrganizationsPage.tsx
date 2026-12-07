import { useMemo, useState } from "react";

import {
    Cloud,
    Building2,
    Plus,
    Search,
    ShieldCheck,
    ShieldAlert,
    Layers3,
    Loader2,
    RefreshCw,
    AlertCircle,
    X,
    LayoutGrid,
} from "lucide-react";

import { useDispatch } from "react-redux";

import AppPageHeader from "@/components/common/AppPageHeader";
import AppStatCard from "@/components/common/AppStatCard";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

import {
    Card,
    CardContent,
} from "@/components/ui/card";

import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs";

import {
    gcpOrganizationApi,
    useGetGcpAccountsQuery,
    useGetGcpOrganizationsQuery,
} from "../api/gcpOrganizationApi";

import GcpAccountCard from "../components/GcpAccountCard";
import GcpAccountFormModal from "../components/GcpAccountFormModal";
import GcpOrganizationCard from "../components/GcpOrganizationCard";
import SyncGcpOrganizationsButton from "../components/SyncGcpOrganizationsButton";

type PageTab = "accounts" | "organizations";

type AccountFilter =
    | "all"
    | "verified"
    | "unverified"
    | "no-organizations";

const resourceGridClassName = `
    grid
    min-w-0
    auto-rows-fr
    grid-cols-1
    items-stretch
    gap-4
    md:grid-cols-2
    xl:grid-cols-3
    2xl:grid-cols-4
`;

export default function GcpOrganizationsPage() {

    const dispatch = useDispatch();

    // ==========================================
    // LOCAL STATE
    // ==========================================

    const [open, setOpen] = useState(false);

    const [tab, setTab] =
        useState<PageTab>("accounts");

    const [search, setSearch] = useState("");

    const [accountFilter, setAccountFilter] =
        useState<AccountFilter>("all");

    // ==========================================
    // API QUERIES
    // ==========================================

    const {
        data: accounts = [],
        isLoading: accountsLoading,
        isFetching: accountsFetching,
        isError: accountsError,
        refetch: refetchAccounts,
    } = useGetGcpAccountsQuery();

    const {
        data: organizations = [],
        isLoading: organizationsLoading,
        isFetching: organizationsFetching,
        isError: organizationsError,
        refetch: refetchOrganizations,
    } = useGetGcpOrganizationsQuery();

    // ==========================================
    // ACCOUNT MAP
    // ==========================================

    const accountMap = useMemo(

        () => new Map(

            accounts.map((account) => [

                account.id,

                account.accountName,

            ])
        ),

        [accounts]
    );

    // ==========================================
    // STATISTICS
    // ==========================================

    const statistics = useMemo(() => {

        return {

            totalAccounts: accounts.length,

            totalOrganizations: organizations.length,

            verifiedAccounts: accounts.filter(
                (account) =>
                    account.credentialsVerified
            ).length,

            unverifiedAccounts: accounts.filter(
                (account) =>
                    !account.credentialsVerified
            ).length,

            noOrganizationAccounts: accounts.filter(
                (account) =>
                    account.organizationCount === 0
            ).length,

        };

    }, [accounts, organizations]);

    // ==========================================
    // SEARCH AND FILTERING
    // ==========================================

    const searchTerm = search.trim().toLowerCase();

    const filteredAccounts = useMemo(() => {

        return accounts.filter((account) => {

            const matchesSearch = [

                account.id,

                account.accountName,

                account.clientEmail,

                account.homeProjectId,

            ]
                .join(" ")
                .toLowerCase()
                .includes(searchTerm);

            if (!matchesSearch) return false;

            switch (accountFilter) {

                case "verified":

                    return account.credentialsVerified;

                case "unverified":

                    return !account.credentialsVerified;

                case "no-organizations":

                    return account.organizationCount === 0;

                default:

                    return true;
            }
        });

    }, [accounts, searchTerm, accountFilter]);

    const filteredOrganizations = useMemo(() => {

        return organizations.filter((organization) =>

            [

                organization.displayName,

                organization.organizationId,

                organization.resourceName,

                organization.directoryCustomerId,

                organization.state,

                accountMap.get(organization.accountId),

            ]
                .join(" ")
                .toLowerCase()
                .includes(searchTerm)
        );

    }, [organizations, accountMap, searchTerm]);

    // ==========================================
    // PAGE STATUS
    // ==========================================

    const isRefreshing =
        accountsFetching || organizationsFetching;

    const activeLoading =
        tab === "accounts"
            ? accountsLoading
            : organizationsLoading;

    const activeError =
        tab === "accounts"
            ? accountsError
            : organizationsError;

    const activeFetching =
        tab === "accounts"
            ? accountsFetching
            : organizationsFetching;

    const totalVisible =
        tab === "accounts"
            ? filteredAccounts.length
            : filteredOrganizations.length;

    const totalAvailable =
        tab === "accounts"
            ? accounts.length
            : organizations.length;

    // ==========================================
    // ACTIONS
    // ==========================================

    const refreshAll = () => {

        void refetchAccounts();

        void refetchOrganizations();
    };

    const clearFilters = () => {

        setSearch("");

        setAccountFilter("all");
    };

    const showAccounts = (
        filter: AccountFilter = "all"
    ) => {

        setSearch("");

        setAccountFilter(filter);

        setTab("accounts");
    };

    const showOrganizations = () => {

        setSearch("");

        setTab("organizations");
    };

    const handleRegistrationSuccess = () => {

        dispatch(
            gcpOrganizationApi.util.invalidateTags([
                "GcpAccount",
                "GcpOrganization",
            ])
        );

        setOpen(false);

        showAccounts();
    };

    // ==========================================
    // ACCOUNT FILTER CONFIGURATION
    // ==========================================

    const accountFilters: {
        value: AccountFilter;
        label: string;
        count: number;
    }[] = [

        {
            value: "all",
            label: "All",
            count: statistics.totalAccounts,
        },

        {
            value: "verified",
            label: "Verified",
            count: statistics.verifiedAccounts,
        },

        {
            value: "unverified",
            label: "Unverified",
            count: statistics.unverifiedAccounts,
        },

        {
            value: "no-organizations",
            label: "No Organizations",
            count: statistics.noOrganizationAccounts,
        },

    ];

    // ==========================================
    // RENDER
    // ==========================================

    return (

        <div className="min-w-0 space-y-6">

            {/* ==================================
                PAGE HEADER
            ================================== */}

            <AppPageHeader
                title="Google Cloud Organizations"
                subtitle="Manage registered GCP accounts and organizations"
                icon={<Building2 className="size-5" />}
                actions={

                    <div className="flex flex-wrap items-center gap-2">

                        <Button
                            type="button"
                            variant="outline"
                            disabled={isRefreshing}
                            onClick={refreshAll}
                            className="gap-2"
                        >

                            <RefreshCw
                                className={`size-4 ${
                                    isRefreshing
                                        ? "animate-spin"
                                        : ""
                                }`}
                            />

                            Refresh

                        </Button>

                        <SyncGcpOrganizationsButton />

                        <Button
                            type="button"
                            onClick={() => setOpen(true)}
                            className="gap-2"
                        >

                            <Plus className="size-4" />

                            Register Account

                        </Button>

                    </div>
                }
            />

            {/* ==================================
                STATISTICS
            ================================== */}

            <div className="grid min-w-0 auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <AppStatCard
                    title="Registered Accounts"
                    value={statistics.totalAccounts}
                    description="Connected Google Cloud accounts"
                    icon={<Cloud />}
                    color="blue"
                    loading={accountsLoading}
                    fetching={accountsFetching}
                    error={accountsError}
                    onClick={() => showAccounts("all")}
                />

                <AppStatCard
                    title="Organizations"
                    value={statistics.totalOrganizations}
                    description="Discovered Google Cloud organizations"
                    icon={<Building2 />}
                    color="violet"
                    loading={organizationsLoading}
                    fetching={organizationsFetching}
                    error={organizationsError}
                    onClick={showOrganizations}
                />

                <AppStatCard
                    title="Verified Accounts"
                    value={statistics.verifiedAccounts}
                    description="Accounts with verified credentials"
                    icon={<ShieldCheck />}
                    color="green"
                    loading={accountsLoading}
                    fetching={accountsFetching}
                    error={accountsError}
                    onClick={() => showAccounts("verified")}
                />

                <AppStatCard
                    title="No Visible Organizations"
                    value={statistics.noOrganizationAccounts}
                    description="Accounts without discovered organizations"
                    icon={<Layers3 />}
                    color="amber"
                    loading={accountsLoading}
                    fetching={accountsFetching}
                    error={accountsError}
                    onClick={() =>
                        showAccounts("no-organizations")
                    }
                />

            </div>

            {/* ==================================
                TABS
            ================================== */}

            <Tabs
                value={tab}
                onValueChange={(value) =>
                    setTab(value as PageTab)
                }
                className="min-w-0 space-y-4"
            >

                {/* ==============================
                    TOOLBAR
                ============================== */}

                <Card
                    className="
                        min-w-0 gap-0 rounded-xl
                        border-border bg-card py-0
                        shadow-sm
                    "
                >

                    <CardContent className="space-y-4 p-4">

                        {/* TAB SELECTOR AND SEARCH */}

                        <div className="flex min-w-0 flex-col justify-between gap-3 lg:flex-row lg:items-center">

                            <TabsList className="h-auto w-fit max-w-full flex-wrap justify-start">

                                <TabsTrigger
                                    value="accounts"
                                    className="gap-2"
                                >

                                    <Cloud className="size-4" />

                                    Accounts

                                    <Badge
                                        variant="secondary"
                                        className="
                                            rounded-md px-1.5
                                            py-0 text-[10px]
                                            tabular-nums
                                        "
                                    >

                                        {accountsLoading || accountsError
                                            ? "—"
                                            : accounts.length}

                                    </Badge>

                                </TabsTrigger>

                                <TabsTrigger
                                    value="organizations"
                                    className="gap-2"
                                >

                                    <Building2 className="size-4" />

                                    Organizations

                                    <Badge
                                        variant="secondary"
                                        className="
                                            rounded-md px-1.5
                                            py-0 text-[10px]
                                            tabular-nums
                                        "
                                    >

                                        {organizationsLoading || organizationsError
                                            ? "—"
                                            : organizations.length}

                                    </Badge>

                                </TabsTrigger>

                            </TabsList>

                            {/* SEARCH INPUT */}

                            <div className="relative w-full lg:max-w-sm">

                                <Search
                                    className="
                                        pointer-events-none absolute
                                        left-3 top-1/2 size-4
                                        -translate-y-1/2
                                        text-muted-foreground
                                    "
                                />

                                <Input
                                    value={search}
                                    aria-label={`Search ${tab}`}
                                    placeholder={
                                        tab === "accounts"
                                            ? "Search accounts..."
                                            : "Search organizations..."
                                    }
                                    className="h-9 pl-9 pr-9 text-sm"
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                />

                                {search && (

                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        aria-label="Clear search"
                                        className="
                                            absolute right-1
                                            top-1/2 size-7
                                            -translate-y-1/2
                                            text-muted-foreground
                                        "
                                        onClick={() => setSearch("")}
                                    >

                                        <X className="size-3.5" />

                                    </Button>

                                )}

                            </div>

                        </div>

                        {/* ACCOUNT FILTERS */}

                        {tab === "accounts" && (

                            <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">

                                <span className="mr-1 text-xs font-medium text-muted-foreground">

                                    Status:

                                </span>

                                {accountFilters.map((filter) => (

                                    <Button
                                        key={filter.value}
                                        type="button"
                                        size="sm"
                                        variant={
                                            accountFilter === filter.value
                                                ? "secondary"
                                                : "ghost"
                                        }
                                        aria-pressed={
                                            accountFilter === filter.value
                                        }
                                        className={`
                                            h-7 gap-1.5 rounded-md
                                            px-2.5 text-xs
                                            ${
                                                accountFilter === filter.value
                                                    ? "border border-primary/20 bg-primary/10 text-primary"
                                                    : "text-muted-foreground"
                                            }
                                        `}
                                        onClick={() =>
                                            setAccountFilter(filter.value)
                                        }
                                    >

                                        {filter.label}

                                        <span className="text-[10px] tabular-nums">

                                            {accountsLoading || accountsError
                                                ? "—"
                                                : filter.count}

                                        </span>

                                    </Button>

                                ))}

                            </div>

                        )}

                        {/* RESULT SUMMARY */}

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">

                            <div className="flex items-center gap-2">

                                <LayoutGrid className="size-3.5 text-muted-foreground" />

                                <span className="text-xs text-muted-foreground">

                                    {activeLoading
                                        ? "Loading resources..."
                                        : activeError
                                            ? "Resources unavailable"
                                            : `Showing ${totalVisible} of ${totalAvailable} ${tab}`}

                                </span>

                                {activeFetching && !activeLoading && (

                                    <Loader2 className="size-3.5 animate-spin text-muted-foreground" />

                                )}

                            </div>

                            {(search ||
                                (tab === "accounts" &&
                                    accountFilter !== "all")) && (

                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 gap-1.5 px-2 text-xs"
                                        onClick={clearFilters}
                                    >

                                        <X className="size-3" />

                                        Clear filters

                                    </Button>

                                )}

                        </div>

                    </CardContent>

                </Card>

                {/* ==================================
                    ACCOUNTS TAB
                ================================== */}

                <TabsContent
                    value="accounts"
                    className="min-w-0 space-y-4"
                >

                    {/* LOADING */}

                    {accountsLoading && (

                        <div className={resourceGridClassName}>

                            {Array.from({ length: 4 }).map(
                                (_, index) => (

                                    <ResourceCardSkeleton
                                        key={index}
                                    />

                                )
                            )}

                        </div>

                    )}

                    {/* ERROR */}

                    {!accountsLoading && accountsError && (

                        <ResourceErrorState
                            title="Unable to load accounts"
                            description="An error occurred while retrieving registered Google Cloud accounts."
                            onRetry={() => {
                                void refetchAccounts();
                            }}
                        />

                    )}

                    {/* EMPTY STATE */}

                    {!accountsLoading &&
                        !accountsError &&
                        filteredAccounts.length === 0 && (

                            <Card className="rounded-xl border-dashed">

                                <CardContent className="flex flex-col items-center justify-center gap-3 p-10 text-center">

                                    <div className="flex size-14 items-center justify-center rounded-xl border border-border bg-muted">

                                        {accountFilter === "unverified" ? (

                                            <ShieldAlert className="size-7 text-muted-foreground" />

                                        ) : (

                                            <Cloud className="size-7 text-muted-foreground" />

                                        )}

                                    </div>

                                    <h3 className="text-sm font-semibold">

                                        {accounts.length === 0
                                            ? "No Accounts Registered"
                                            : "No Matching Accounts"}

                                    </h3>

                                    <p className="max-w-sm text-xs leading-5 text-muted-foreground">

                                        {accounts.length === 0
                                            ? "Register a Google Cloud service account to discover and manage your cloud resources."
                                            : "Try changing your search or account filters."}

                                    </p>

                                    {accounts.length === 0 ? (

                                        <Button
                                            type="button"
                                            size="sm"
                                            className="mt-2 gap-2"
                                            onClick={() => setOpen(true)}
                                        >

                                            <Plus className="size-4" />

                                            Register Account

                                        </Button>

                                    ) : (

                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="mt-2"
                                            onClick={clearFilters}
                                        >

                                            Clear Filters

                                        </Button>

                                    )}

                                </CardContent>

                            </Card>

                        )}

                    {/* ACCOUNT GRID */}

                    {!accountsLoading &&
                        !accountsError &&
                        filteredAccounts.length > 0 && (

                            <div className={resourceGridClassName}>

                                {filteredAccounts.map((account) => (

                                    <GcpAccountCard
                                        key={account.id}
                                        account={account}
                                    />

                                ))}

                            </div>

                        )}

                </TabsContent>

                {/* ==================================
                    ORGANIZATIONS TAB
                ================================== */}

                <TabsContent
                    value="organizations"
                    className="min-w-0 space-y-4"
                >

                    {/* LOADING */}

                    {organizationsLoading && (

                        <div className={resourceGridClassName}>

                            {Array.from({ length: 4 }).map(
                                (_, index) => (

                                    <ResourceCardSkeleton
                                        key={index}
                                    />

                                )
                            )}

                        </div>

                    )}

                    {/* ERROR */}

                    {!organizationsLoading &&
                        organizationsError && (

                            <ResourceErrorState
                                title="Unable to load organizations"
                                description="An error occurred while retrieving Google Cloud organizations."
                                onRetry={() => {
                                    void refetchOrganizations();
                                }}
                            />

                        )}

                    {/* EMPTY STATE */}

                    {!organizationsLoading &&
                        !organizationsError &&
                        filteredOrganizations.length === 0 && (

                            <Card className="rounded-xl border-dashed">

                                <CardContent className="flex flex-col items-center justify-center gap-3 p-10 text-center">

                                    <div className="flex size-14 items-center justify-center rounded-xl border border-border bg-muted">

                                        <Building2 className="size-7 text-muted-foreground" />

                                    </div>

                                    <h3 className="text-sm font-semibold">

                                        {organizations.length === 0
                                            ? "No Visible Organizations"
                                            : "No Matching Organizations"}

                                    </h3>

                                    <p className="max-w-md text-xs leading-5 text-muted-foreground">

                                        {organizations.length === 0
                                            ? "Your registered accounts may not belong to an organization, or their service accounts may not have permission to discover organizations."
                                            : "Try searching with a different organization name or ID."}

                                    </p>

                                    <div className="mt-2 flex flex-wrap justify-center gap-2">

                                        {search ? (

                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={clearFilters}
                                            >

                                                Clear Search

                                            </Button>

                                        ) : (

                                            <>

                                                <SyncGcpOrganizationsButton />

                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() =>
                                                        showAccounts()
                                                    }
                                                >

                                                    View Accounts

                                                </Button>

                                            </>

                                        )}

                                    </div>

                                </CardContent>

                            </Card>

                        )}

                    {/* ORGANIZATION GRID */}

                    {!organizationsLoading &&
                        !organizationsError &&
                        filteredOrganizations.length > 0 && (

                            <div className={resourceGridClassName}>

                                {filteredOrganizations.map(
                                    (organization) => (

                                        <GcpOrganizationCard
                                            key={organization.id}
                                            organization={organization}
                                            accountName={
                                                accountMap.get(
                                                    organization.accountId
                                                )
                                            }
                                        />

                                    )
                                )}

                            </div>

                        )}

                </TabsContent>

            </Tabs>

            {/* ==================================
                REGISTER ACCOUNT MODAL
            ================================== */}

            <GcpAccountFormModal
                open={open}
                onClose={() => setOpen(false)}
                onSuccess={handleRegistrationSuccess}
            />

        </div>
    );
}

// ==============================================
// RESOURCE CARD SKELETON
// ==============================================

function ResourceCardSkeleton() {

    return (

        <Card
            aria-hidden="true"
            className="
                flex h-full min-w-0 flex-col
                gap-0 overflow-hidden
                rounded-xl border-border py-0
            "
        >

            <CardContent className="flex-1 space-y-4 p-4">

                <div className="flex items-center gap-3">

                    <div className="size-10 shrink-0 animate-pulse rounded-lg bg-muted" />

                    <div className="flex-1 space-y-2">

                        <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />

                        <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />

                    </div>

                </div>

                <div className="flex gap-2">

                    <div className="h-5 w-20 animate-pulse rounded-md bg-muted" />

                    <div className="h-5 w-24 animate-pulse rounded-md bg-muted" />

                </div>

                <div className="space-y-4 rounded-lg border border-border/70 p-3">

                    {Array.from({ length: 3 }).map(
                        (_, index) => (

                            <div
                                key={index}
                                className="space-y-2"
                            >

                                <div className="h-3 w-24 animate-pulse rounded bg-muted" />

                                <div className="h-3 w-full animate-pulse rounded bg-muted" />

                            </div>

                        )
                    )}

                </div>

                <div className="h-5 w-28 animate-pulse rounded bg-muted" />

            </CardContent>

            <div className="flex justify-between border-t bg-muted/20 p-3">

                <div className="h-8 w-20 animate-pulse rounded-md bg-muted" />

                <div className="h-8 w-20 animate-pulse rounded-md bg-muted" />

            </div>

        </Card>
    );
}

// ==============================================
// RESOURCE ERROR STATE
// ==============================================

interface ResourceErrorStateProps {

    title: string;

    description: string;

    onRetry: () => void;
}

function ResourceErrorState({

    title,

    description,

    onRetry,

}: ResourceErrorStateProps) {

    return (

        <Card className="rounded-xl border-destructive/20">

            <CardContent
                role="alert"
                className="flex flex-col items-center justify-center gap-3 p-10 text-center"
            >

                <div
                    className="
                        flex size-12 items-center
                        justify-center rounded-xl
                        border border-destructive/20
                        bg-destructive/10
                    "
                >

                    <AlertCircle className="size-6 text-destructive" />

                </div>

                <h3 className="text-sm font-semibold">

                    {title}

                </h3>

                <p className="max-w-md text-xs leading-5 text-muted-foreground">

                    {description}

                </p>

                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-2 gap-2"
                    onClick={onRetry}
                >

                    <RefreshCw className="size-3.5" />

                    Retry

                </Button>

            </CardContent>

        </Card>
    );
}