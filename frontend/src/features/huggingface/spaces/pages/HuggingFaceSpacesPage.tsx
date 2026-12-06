import { useMemo, useState } from "react";

import {
    useNavigate,
    useSearchParams,
} from "react-router-dom";

import {
    Activity,
    AlertCircle,
    Box,
    Boxes,
    Moon,
    PauseCircle,
    RefreshCw,
    Search,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import AppPageHeader from "@/components/common/AppPageHeader";

import {
    useGetHuggingFaceAccountsQuery,
} from "../../accounts/api/huggingFaceAccountApi";

import {
    useGetHuggingFaceSpacesQuery,
    useSyncHuggingFaceSpacesMutation,
} from "../api/huggingFaceSpaceApi";

import SpaceCard from "../components/SpaceCard";
import SyncSpacesButton from "../components/SyncSpacesButton";

import {
    getSpaceDetailsPath,
} from "../types/space.types";

export default function HuggingFaceSpacesPage() {

    const navigate = useNavigate();

    const [searchParams, setSearchParams] =
        useSearchParams();

    const selectedAccount =
        searchParams.get("accountId") || "all";

    const [search, setSearch] = useState("");
    const [selectedStatus, setSelectedStatus] = useState("all");
    const [selectedSdk, setSelectedSdk] = useState("all");

    const {
        data: accounts = [],
        isLoading: accountsLoading,
        isError: accountsError,
    } = useGetHuggingFaceAccountsQuery();

    const {
        data: spaces = [],
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetHuggingFaceSpacesQuery();

    const [syncSpaces] =
        useSyncHuggingFaceSpacesMutation();

    const [syncingAll, setSyncingAll] = useState(false);

    // Account filter

    const accountSpaces = useMemo(() => {

        if (selectedAccount === "all") {
            return spaces;
        }

        return spaces.filter(
            (space) => space.accountId === selectedAccount
        );

    }, [spaces, selectedAccount]);

    // Search and filters

    const filteredSpaces = useMemo(() => {

        const query = search.trim().toLowerCase();

        return accountSpaces.filter((space) => {

            const matchesSearch =
                !query ||
                [
                    space.spaceName,
                    space.spaceId,
                    space.title,
                    space.author,
                    space.description,
                    space.currentHardware,
                ].some((value) =>
                    value?.toLowerCase().includes(query)
                );

            const matchesStatus =
                selectedStatus === "all" ||
                space.stage === selectedStatus;

            const matchesSdk =
                selectedSdk === "all" ||
                space.sdk === selectedSdk;

            return (
                matchesSearch &&
                matchesStatus &&
                matchesSdk
            );
        });

    }, [
        accountSpaces,
        search,
        selectedStatus,
        selectedSdk,
    ]);

    // Available SDKs

    const sdkOptions = useMemo(() => {

        return [
            ...new Set(
                accountSpaces
                    .map((space) => space.sdk)
                    .filter((sdk): sdk is string => Boolean(sdk))
            ),
        ];

    }, [accountSpaces]);

    // Available runtime stages

    const statusOptions = useMemo(() => {

        return [
            ...new Set(
                accountSpaces
                    .map((space) => space.stage)
                    .filter((stage): stage is string => Boolean(stage))
            ),
        ];

    }, [accountSpaces]);

    // Dashboard statistics

    const statistics = [

        {
            label: "Total Spaces",
            value: accountSpaces.length,
            icon: Boxes,
            color: "text-blue-500",
            background: "bg-blue-500/10",
        },
        {
            label: "Running",
            value: accountSpaces.filter(
                (space) => space.stage === "RUNNING"
            ).length,
            icon: Activity,
            color: "text-emerald-500",
            background: "bg-emerald-500/10",
        },
        {
            label: "Sleeping",
            value: accountSpaces.filter(
                (space) => space.stage === "SLEEPING"
            ).length,
            icon: Moon,
            color: "text-amber-500",
            background: "bg-amber-500/10",
        },
        {
            label: "Paused",
            value: accountSpaces.filter(
                (space) => space.stage === "PAUSED"
            ).length,
            icon: PauseCircle,
            color: "text-gray-500",
            background: "bg-gray-500/10",
        },
        {
            label: "Failed",
            value: accountSpaces.filter(
                (space) =>
                    space.stage?.includes("ERROR") ||
                    space.stage === "NO_APP_FILE"
            ).length,
            icon: AlertCircle,
            color: "text-red-500",
            background: "bg-red-500/10",
        },
    ];

    // Synchronize all registered accounts

    const handleSyncAll = async () => {

        if (syncingAll || accounts.length === 0) return;

        setSyncingAll(true);

        let syncedCount = 0;
        let failedCount = 0;

        try {

            for (const account of accounts) {

                try {

                    const result = await syncSpaces(
                        account.accountId
                    ).unwrap();

                    syncedCount += result.length;

                } catch {
                    failedCount++;
                }
            }

            if (failedCount > 0) {

                toast.warning(
                    `Synced ${syncedCount} Spaces. ${failedCount} account(s) failed.`
                );

            } else {

                toast.success(
                    `Successfully synchronized ${syncedCount} Spaces`
                );
            }

        } finally {
            setSyncingAll(false);
        }
    };

    const handleAccountChange = (accountId: string) => {

        setSearchParams((previous) => {

            const next = new URLSearchParams(previous);

            if (accountId === "all") {
                next.delete("accountId");
            } else {
                next.set("accountId", accountId);
            }

            return next;
        });

        setSelectedStatus("all");
        setSelectedSdk("all");
    };

    return (
        <div className="space-y-6">

            {/* Page Header */}

            <AppPageHeader
                title="Spaces"
                subtitle="Manage and monitor your Hugging Face Spaces."
                actions={
                    <div className="flex flex-wrap items-center gap-2">

                        <Button
                            variant="outline"
                            disabled={isFetching}
                            onClick={() => refetch()}
                        >
                            <RefreshCw
                                className={`size-4 ${
                                    isFetching ? "animate-spin" : ""
                                }`}
                            />
                            Refresh
                        </Button>

                        {selectedAccount === "all" ? (

                            <Button
                                disabled={
                                    syncingAll ||
                                    accountsLoading ||
                                    accountsError ||
                                    accounts.length === 0
                                }
                                onClick={handleSyncAll}
                            >
                                <RefreshCw
                                    className={`size-4 ${
                                        syncingAll ? "animate-spin" : ""
                                    }`}
                                />

                                {syncingAll
                                    ? "Synchronizing..."
                                    : "Sync All Spaces"}
                            </Button>

                        ) : (

                            <SyncSpacesButton
                                accountId={selectedAccount}
                                disabled={syncingAll}
                            />

                        )}

                    </div>
                }
            />

            {/* Statistics */}

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-5">

                {statistics.map((stat) => {

                    const Icon = stat.icon;

                    return (
                        <div
                            key={stat.label}
                            className="flex items-center justify-between rounded-xl border bg-card p-4 shadow-sm"
                        >

                            <div>

                                <p className="text-sm text-muted-foreground">
                                    {stat.label}
                                </p>

                                {isLoading ? (

                                    <Skeleton className="mt-2 h-8 w-12" />

                                ) : (

                                    <h2 className="mt-1 text-3xl font-semibold">
                                        {isError ? "—" : stat.value}
                                    </h2>

                                )}

                            </div>

                            <div className={`rounded-xl p-3 ${stat.background}`}>
                                <Icon className={`size-5 ${stat.color}`} />
                            </div>

                        </div>
                    );
                })}

            </div>

            {/* Filters */}

            <div className="space-y-4 rounded-xl border bg-card p-4">

                <div className="flex flex-wrap items-center justify-between gap-2">

                    <div>

                        <h2 className="font-semibold">
                            Space Inventory
                        </h2>

                        <p className="text-sm text-muted-foreground">
                            Showing {filteredSpaces.length} of{" "}
                            {accountSpaces.length} Spaces
                        </p>

                    </div>

                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">

                    {/* Search */}

                    <div className="relative">

                        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                        <Input
                            className="pl-9"
                            placeholder="Search Spaces..."
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                        />

                    </div>

                    {/* Account Filter */}

                    <Select
                        value={selectedAccount}
                        onValueChange={handleAccountChange}
                    >

                        <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select account" />
                        </SelectTrigger>

                        <SelectContent>

                            <SelectItem value="all">
                                All Accounts
                            </SelectItem>

                            {accounts.map((account) => (
                                <SelectItem
                                    key={account.accountId}
                                    value={account.accountId}
                                >
                                    {account.email || account.name}
                                </SelectItem>
                            ))}

                        </SelectContent>

                    </Select>

                    {/* Status Filter */}

                    <Select
                        value={selectedStatus}
                        onValueChange={setSelectedStatus}
                    >

                        <SelectTrigger className="w-full">
                            <SelectValue placeholder="Runtime status" />
                        </SelectTrigger>

                        <SelectContent>

                            <SelectItem value="all">
                                All Statuses
                            </SelectItem>

                            {statusOptions.map((status) => (
                                <SelectItem
                                    key={status}
                                    value={status}
                                >
                                    {status.replaceAll("_", " ")}
                                </SelectItem>
                            ))}

                        </SelectContent>

                    </Select>

                    {/* SDK Filter */}

                    <Select
                        value={selectedSdk}
                        onValueChange={setSelectedSdk}
                    >

                        <SelectTrigger className="w-full">
                            <SelectValue placeholder="SDK" />
                        </SelectTrigger>

                        <SelectContent>

                            <SelectItem value="all">
                                All SDKs
                            </SelectItem>

                            {sdkOptions.map((sdk) => (
                                <SelectItem
                                    key={sdk}
                                    value={sdk}
                                >
                                    {sdk}
                                </SelectItem>
                            ))}

                        </SelectContent>

                    </Select>

                </div>

                {accountsError && (
                    <p className="text-sm text-destructive">
                        Unable to load registered accounts.
                    </p>
                )}

            </div>

            {/* Loading */}

            {isLoading && (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {[1, 2, 3, 4, 5, 6].map((item) => (
                        <Skeleton
                            key={item}
                            className="h-[350px] rounded-xl"
                        />
                    ))}

                </div>
            )}

            {/* Error */}

            {!isLoading && isError && (
                <div className="rounded-xl border border-dashed py-16 text-center">

                    <AlertCircle className="mx-auto mb-3 size-10 text-destructive" />

                    <h3 className="font-semibold">
                        Unable to load Spaces
                    </h3>

                    <p className="mt-1 text-sm text-muted-foreground">
                        Check your backend connection.
                    </p>

                    <Button
                        className="mt-4"
                        variant="outline"
                        onClick={() => refetch()}
                    >
                        Try Again
                    </Button>

                </div>
            )}

            {/* Empty State */}

            {!isLoading &&
                !isError &&
                filteredSpaces.length === 0 && (

                    <div className="rounded-xl border border-dashed bg-card py-20 text-center">

                        <Box className="mx-auto mb-4 size-12 text-muted-foreground" />

                        <h3 className="text-lg font-semibold">
                            No Spaces found
                        </h3>

                        <p className="mt-2 text-sm text-muted-foreground">
                            {accountSpaces.length === 0
                                ? "Synchronize your Hugging Face accounts to discover Spaces."
                                : "Try changing your search or filters."}
                        </p>

                        {accountSpaces.length > 0 && (

                            <Button
                                className="mt-4"
                                variant="outline"
                                onClick={() => {
                                    setSearch("");
                                    setSelectedStatus("all");
                                    setSelectedSdk("all");
                                }}
                            >
                                Clear Filters
                            </Button>

                        )}

                    </div>
                )}

            {/* Space Cards */}

            {!isLoading && !isError && (

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {filteredSpaces.map((space) => (

                        <SpaceCard
                            key={`${space.accountId}:${space.spaceId}`}
                            space={space}
                            onView={(item) =>
                                navigate(getSpaceDetailsPath(item))
                            }
                        />

                    ))}

                </div>

            )}

        </div>
    );
}