import { useMemo, useState } from "react";

import {
    useNavigate,
    useSearchParams,
} from "react-router-dom";

import {
    Database,
    HardDrive,
    Files,
    Globe,
    Lock,
    Search,
    RefreshCw,
    AlertCircle,
    Plus,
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
    useGetHuggingFaceBucketsQuery,
    useSyncHuggingFaceBucketsMutation,
} from "../api/huggingFaceBucketApi";

import BucketCard from "../components/BucketCard";
import SyncBucketsButton from "../components/SyncBucketsButton";
import CreateBucketDialog from "../components/CreateBucketDialog";

import {
    formatBytes,
    getBucketDetailsPath,
} from "../utils/bucket.utils";

const HuggingFaceBucketsPage = () => {

    const navigate = useNavigate();

    const [searchParams, setSearchParams] = useSearchParams();

    const selectedAccount =
        searchParams.get("accountId") ?? "all";

    const [search, setSearch] = useState("");

    const [visibility, setVisibility] = useState("all");

    const [syncingAll, setSyncingAll] = useState(false);

    const [createDialogOpen, setCreateDialogOpen] =
        useState(false);

    const {
        data: accounts = [],
        isLoading: accountsLoading,
        isError: accountsError,
        refetch: refetchAccounts,
    } = useGetHuggingFaceAccountsQuery();

    const {
        data: buckets = [],
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetHuggingFaceBucketsQuery();

    const [syncBuckets] =
        useSyncHuggingFaceBucketsMutation();

    // Filter buckets by selected account

    const accountBuckets = useMemo(() => {

        if (selectedAccount === "all") {
            return buckets;
        }

        return buckets.filter(
            bucket => bucket.accountId === selectedAccount
        );

    }, [buckets, selectedAccount]);

    // Search and visibility filtering

    const filteredBuckets = useMemo(() => {

        const query = search.trim().toLowerCase();

        return accountBuckets.filter(bucket => {

            const matchesSearch =
                !query ||
                [
                    bucket.bucketName,
                    bucket.bucketId,
                    bucket.owner,
                    bucket.author,
                ].some(value =>
                    value?.toLowerCase().includes(query)
                );

            const matchesVisibility =
                visibility === "all" ||
                (
                    visibility === "private" &&
                    bucket.privateBucket === true
                ) ||
                (
                    visibility === "public" &&
                    bucket.privateBucket === false
                ) ||
                (
                    visibility === "unknown" &&
                    bucket.privateBucket === null
                );

            return matchesSearch && matchesVisibility;

        });

    }, [accountBuckets, search, visibility]);

    // Dashboard statistics

    const stats = useMemo(() => ({

        total: accountBuckets.length,

        storage: accountBuckets.reduce(
            (total, bucket) => total + (bucket.size ?? 0),
            0
        ),

        files: accountBuckets.reduce(
            (total, bucket) => total + (bucket.totalFiles ?? 0),
            0
        ),

        public: accountBuckets.filter(
            bucket => bucket.privateBucket === false
        ).length,

        private: accountBuckets.filter(
            bucket => bucket.privateBucket === true
        ).length,

    }), [accountBuckets]);

    const statCards = [
        {
            label: "Total Buckets",
            value: stats.total.toLocaleString(),
            icon: Database,
            color: "text-blue-500",
            background: "bg-blue-500/10",
        },
        {
            label: "Reported Storage",
            value: formatBytes(stats.storage),
            icon: HardDrive,
            color: "text-violet-500",
            background: "bg-violet-500/10",
        },
        {
            label: "Reported Files",
            value: stats.files.toLocaleString(),
            icon: Files,
            color: "text-cyan-500",
            background: "bg-cyan-500/10",
        },
        {
            label: "Public Buckets",
            value: stats.public.toLocaleString(),
            icon: Globe,
            color: "text-emerald-500",
            background: "bg-emerald-500/10",
        },
        {
            label: "Private Buckets",
            value: stats.private.toLocaleString(),
            icon: Lock,
            color: "text-amber-500",
            background: "bg-amber-500/10",
        },
    ];

    const handleAccountChange = (accountId: string) => {

        setSearchParams(previous => {

            const params = new URLSearchParams(previous);

            if (accountId === "all") {

                params.delete("accountId");

            } else {

                params.set("accountId", accountId);

            }

            return params;

        });

        setVisibility("all");

    };

    // Synchronize every registered account

    const handleSyncAll = async () => {

        if (!accounts.length) {

            toast.error("No Hugging Face accounts available");

            return;
        }

        setSyncingAll(true);

        let totalBuckets = 0;
        let successfulAccounts = 0;
        let failedAccounts = 0;

        try {

            for (const account of accounts) {

                try {

                    const result = await syncBuckets(
                        account.accountId
                    ).unwrap();

                    totalBuckets += result.length;

                    successfulAccounts++;

                } catch {

                    failedAccounts++;

                }
            }

            if (failedAccounts > 0) {

                toast.warning(
                    `Synced ${successfulAccounts} accounts. ${failedAccounts} accounts failed.`
                );

            } else {

                toast.success(
                    `Synchronization completed. ${totalBuckets} buckets available.`
                );

            }

        } finally {

            setSyncingAll(false);

        }
    };

    return (
        <div className="space-y-6">

            <AppPageHeader
                title="Buckets"
                subtitle="Manage and monitor your Hugging Face storage buckets."
                actions={

                    <div className="flex flex-wrap items-center gap-2">

                        <Button
                            variant="outline"
                            onClick={() => refetch()}
                            disabled={isFetching || syncingAll}
                        >
                            <RefreshCw
                                className={`size-4 ${isFetching ? "animate-spin" : ""}`}
                            />
                            Refresh
                        </Button>

                        {selectedAccount === "all" ? (

                            <Button
                                onClick={handleSyncAll}
                                disabled={
                                    syncingAll ||
                                    accountsLoading ||
                                    accountsError ||
                                    !accounts.length
                                }
                            >

                                <RefreshCw
                                    className={`size-4 ${syncingAll ? "animate-spin" : ""}`}
                                />

                                {syncingAll
                                    ? "Syncing All Buckets..."
                                    : "Sync All Buckets"}

                            </Button>

                        ) : (

                            <SyncBucketsButton
                                accountId={selectedAccount}
                                disabled={syncingAll}
                            />

                        )}

                        {/* Create Bucket Button */}

                        <Button
                            onClick={() => setCreateDialogOpen(true)}
                            disabled={
                                syncingAll ||
                                accountsLoading ||
                                accountsError ||
                                !accounts.length
                            }
                        >

                            <Plus className="size-4" />

                            Create Bucket

                        </Button>

                    </div>
                }
            />

            {/* Statistics */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">

                {statCards.map(stat => (

                    <div
                        key={stat.label}
                        className="rounded-xl border bg-card p-4"
                    >

                        <div className="flex items-center justify-between">

                            <span className="text-sm text-muted-foreground">
                                {stat.label}
                            </span>

                            <div className={`rounded-lg p-2 ${stat.background}`}>

                                <stat.icon className={`size-4 ${stat.color}`} />

                            </div>

                        </div>

                        <div className="mt-3 text-2xl font-bold">

                            {isLoading
                                ? <Skeleton className="h-8 w-20" />
                                : stat.value}

                        </div>

                    </div>

                ))}

            </div>

            {/* Filters */}

            <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 lg:flex-row">

                <div className="relative flex-1">

                    <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                        placeholder="Search buckets..."
                        value={search}
                        onChange={event => setSearch(event.target.value)}
                        className="pl-9"
                    />

                </div>

                <Select
                    value={selectedAccount}
                    onValueChange={handleAccountChange}
                    disabled={accountsLoading || accountsError || syncingAll}
                >

                    <SelectTrigger className="w-full lg:w-64">
                        <SelectValue placeholder="Select account" />
                    </SelectTrigger>

                    <SelectContent>

                        <SelectItem value="all">
                            All Accounts
                        </SelectItem>

                        {accounts.map(account => (

                            <SelectItem
                                key={account.accountId}
                                value={account.accountId}
                            >
                                {account.email || account.name}
                            </SelectItem>

                        ))}

                    </SelectContent>

                </Select>

                <Select
                    value={visibility}
                    onValueChange={setVisibility}
                >

                    <SelectTrigger className="w-full lg:w-44">
                        <SelectValue />
                    </SelectTrigger>

                    <SelectContent>

                        <SelectItem value="all">
                            All Visibility
                        </SelectItem>

                        <SelectItem value="public">
                            Public
                        </SelectItem>

                        <SelectItem value="private">
                            Private
                        </SelectItem>

                        <SelectItem value="unknown">
                            Unknown
                        </SelectItem>

                    </SelectContent>

                </Select>

            </div>

            {accountsError && (

                <div className="flex items-center justify-between gap-3 rounded-lg border p-4 text-sm">

                    <span>Unable to load registered accounts.</span>

                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => refetchAccounts()}
                    >
                        Retry
                    </Button>

                </div>

            )}

            <div className="text-sm text-muted-foreground">

                Showing {filteredBuckets.length} of {accountBuckets.length} buckets

            </div>

            {/* Loading */}

            {isLoading ? (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {Array.from({ length: 6 }).map((_, index) => (

                        <Skeleton
                            key={index}
                            className="h-80 rounded-xl"
                        />

                    ))}

                </div>

            ) : isError ? (

                <div className="flex flex-col items-center gap-3 rounded-xl border p-12 text-center">

                    <AlertCircle className="size-10 text-destructive" />

                    <h3 className="font-semibold">
                        Failed to load buckets
                    </h3>

                    <Button
                        variant="outline"
                        onClick={() => refetch()}
                    >
                        Retry
                    </Button>

                </div>

            ) : filteredBuckets.length === 0 ? (

                <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-12 text-center">

                    <Database className="size-12 text-muted-foreground" />

                    <h3 className="text-lg font-semibold">
                        No buckets found
                    </h3>

                    <p className="text-sm text-muted-foreground">

                        {accountBuckets.length === 0
                            ? "Synchronize your Hugging Face account to discover storage buckets."
                            : "Try changing your search or visibility filters."}

                    </p>

                    {accountBuckets.length > 0 && (

                        <Button
                            variant="outline"
                            onClick={() => {
                                setSearch("");
                                setVisibility("all");
                            }}
                        >
                            Clear Filters
                        </Button>

                    )}

                </div>

            ) : (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {filteredBuckets.map(bucket => (

                        <BucketCard
                            key={`${bucket.accountId}:${bucket.bucketId}`}
                            bucket={bucket}
                            onView={bucket =>
                                navigate(getBucketDetailsPath(bucket))
                            }
                        />

                    ))}

                </div>

            )}

            {/* Create Bucket Dialog */}

            {createDialogOpen && (

                <CreateBucketDialog
                    open={createDialogOpen}
                    onOpenChange={setCreateDialogOpen}
                    defaultAccountId={selectedAccount}
                    onSuccess={bucket => {

                        handleAccountChange(bucket.accountId);

                        setSearch("");

                        setVisibility("all");

                    }}
                />

            )}

        </div>
    );
};

export default HuggingFaceBucketsPage;