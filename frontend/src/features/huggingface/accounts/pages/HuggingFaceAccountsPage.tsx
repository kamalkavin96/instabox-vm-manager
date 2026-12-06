import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    AlertCircle,
    BadgeCheck,
    Crown,
    KeyRound,
    Loader2,
    Plus,
    RefreshCw,
    Search,
    Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

import AppPageHeader from "@/components/common/AppPageHeader";

import AccountCard from "../components/AccountCard";
import AddAccountModal from "../components/AddAccountModal";
import DeleteAccountModal from "../components/DeleteAccountModal";

import { useGetHuggingFaceAccountsQuery } from "../api/huggingFaceAccountApi";
import type { HuggingFaceAccount } from "../types/account.types";

export default function HuggingFaceAccountsPage() {

    const navigate = useNavigate();

    const [search, setSearch] = useState("");
    const [addModalOpen, setAddModalOpen] = useState(false);

    const [deleteAccount, setDeleteAccount] =
        useState<HuggingFaceAccount | null>(null);

    const {
        data: accounts = [],
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetHuggingFaceAccountsQuery();

    const filteredAccounts = useMemo(() => {

        const query = search.trim().toLowerCase();

        if (!query) return accounts;

        return accounts.filter((account) =>
            [
                account.name,
                account.fullname,
                account.email,
                account.accountId,
            ].some((value) =>
                value?.toLowerCase().includes(query)
            )
        );

    }, [accounts, search]);

    const statistics = useMemo(() => [

        {
            label: "Total Accounts",
            value: accounts.length,
            icon: Users,
            color: "text-blue-500",
            background: "bg-blue-500/10",
        },
        {
            label: "Verified Accounts",
            value: accounts.filter(
                (account) => account.emailVerified
            ).length,
            icon: BadgeCheck,
            color: "text-emerald-500",
            background: "bg-emerald-500/10",
        },
        {
            label: "PRO Accounts",
            value: accounts.filter(
                (account) => account.isPro
            ).length,
            icon: Crown,
            color: "text-amber-500",
            background: "bg-amber-500/10",
        },
        {
            label: "Write Access",
            value: accounts.filter(
                (account) => account.tokenRole === "write"
            ).length,
            icon: KeyRound,
            color: "text-violet-500",
            background: "bg-violet-500/10",
        },

    ], [accounts]);

    const handleViewAccount = (account: HuggingFaceAccount) => {
        navigate(
            `/huggingface/accounts/${encodeURIComponent(account.accountId)}`
        );
    };

    return (
        <div className="space-y-6">

            {/* Page Header */}

            <AppPageHeader
                title="Accounts"
                subtitle="Manage your connected Hugging Face accounts."
                actions={
                    <div className="flex items-center gap-2">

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

                        <Button
                            onClick={() => setAddModalOpen(true)}
                        >
                            <Plus className="size-4" />
                            Add Account
                        </Button>

                    </div>
                }
            />

            {/* Statistics */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                {statistics.map((stat) => {

                    const Icon = stat.icon;

                    return (
                        <div
                            key={stat.label}
                            className="flex items-center justify-between rounded-xl border bg-card p-5 shadow-sm"
                        >
                            <div>
                                <p className="text-sm text-muted-foreground">
                                    {stat.label}
                                </p>

                                {isLoading ? (
                                    <Skeleton className="mt-2 h-8 w-12" />
                                ) : (
                                    <h2 className="mt-1 text-3xl font-semibold tracking-tight">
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

            {/* Search Toolbar */}

            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">

                <div>
                    <h2 className="text-lg font-semibold">
                        Connected Accounts
                    </h2>

                    <p className="text-sm text-muted-foreground">
                        {filteredAccounts.length} of {accounts.length} accounts
                    </p>
                </div>

                <div className="relative w-full sm:w-80">

                    <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                        placeholder="Search accounts..."
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                        className="pl-9"
                    />

                </div>
            </div>

            {/* Loading State */}

            {isLoading && (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {[1, 2, 3].map((item) => (
                        <Skeleton
                            key={item}
                            className="h-[300px] rounded-xl"
                        />
                    ))}
                </div>
            )}

            {/* Error State */}

            {isError && !isLoading && (
                <div className="flex flex-col items-center rounded-xl border border-dashed py-16 text-center">

                    <AlertCircle className="mb-3 size-10 text-destructive" />

                    <h3 className="font-semibold">
                        Unable to load accounts
                    </h3>

                    <p className="mt-1 text-sm text-muted-foreground">
                        Check your backend connection and try again.
                    </p>

                    <Button
                        variant="outline"
                        className="mt-4"
                        disabled={isFetching}
                        onClick={() => refetch()}
                    >
                        {isFetching && (
                            <Loader2 className="size-4 animate-spin" />
                        )}
                        Try Again
                    </Button>

                </div>
            )}

            {/* Empty State */}

            {!isLoading && !isError && accounts.length === 0 && (
                <div className="flex flex-col items-center rounded-xl border border-dashed bg-card py-20 text-center">

                    <div className="mb-4 rounded-2xl bg-muted p-4">
                        <Users className="size-8 text-muted-foreground" />
                    </div>

                    <h3 className="text-lg font-semibold">
                        No Hugging Face accounts
                    </h3>

                    <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                        Connect your first account to manage buckets,
                        models, datasets and Spaces.
                    </p>

                    <Button
                        className="mt-5"
                        onClick={() => setAddModalOpen(true)}
                    >
                        <Plus className="size-4" />
                        Add Account
                    </Button>

                </div>
            )}

            {/* No Search Results */}

            {!isLoading &&
                !isError &&
                accounts.length > 0 &&
                filteredAccounts.length === 0 && (
                    <div className="rounded-xl border border-dashed py-16 text-center">

                        <Search className="mx-auto mb-3 size-8 text-muted-foreground" />

                        <h3 className="font-medium">
                            No matching accounts
                        </h3>

                        <Button
                            variant="ghost"
                            onClick={() => setSearch("")}
                        >
                            Clear Search
                        </Button>

                    </div>
                )}

            {/* Account Grid */}

            {!isLoading && !isError && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {filteredAccounts.map((account) => (
                        <AccountCard
                            key={account.accountId}
                            account={account}
                            onView={handleViewAccount}
                            onDelete={setDeleteAccount}
                        />
                    ))}

                </div>
            )}

            {/* Modals */}

            <AddAccountModal
                open={addModalOpen}
                onClose={() => setAddModalOpen(false)}
            />

            <DeleteAccountModal
                account={deleteAccount}
                onClose={() => setDeleteAccount(null)}
            />

        </div>
    );
}