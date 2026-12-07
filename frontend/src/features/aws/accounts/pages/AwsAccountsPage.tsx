import { useState } from "react";
import { useDispatch } from "react-redux";

import {
    Cloud,
    Plus,
    Search,
    ShieldCheck,
    ShieldAlert,
    KeyRound,
    RefreshCw,
    Loader2,
    X,
} from "lucide-react";

import AppPageHeader from "@/components/common/AppPageHeader";
import AppStatCard from "@/components/common/AppStatCard";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
    Card,
    CardContent,
} from "@/components/ui/card";

import {
    awsAccountApi,
    useGetAwsAccountsQuery,
} from "../api/awsAccountApi";

import AwsAccountCard from "../components/AwsAccountCard";
import AwsAccountFormModal from "../components/AwsAccountFormModal";
import SyncAwsAccountsButton from "../components/SyncAwsAccountsButton";

type AccountFilter =
    | "all"
    | "verified"
    | "unverified"
    | "temporary";

export default function AwsAccountsPage() {

    const dispatch = useDispatch();

    const [open, setOpen] = useState(false);

    const [search, setSearch] = useState("");

    const [filter, setFilter] =
        useState<AccountFilter>("all");

    const {

        data: accounts = [],

        isLoading,

        isFetching,

        isError,

        refetch,

    } = useGetAwsAccountsQuery();

    const isVerified = (account: typeof accounts[number]) =>

        account.credentialsVerified &&
        (
            !account.credentialExpiresAt ||
            new Date(account.credentialExpiresAt).getTime() > Date.now()
        );

    const verifiedCount = accounts.filter(isVerified).length;

    const temporaryCount = accounts.filter(
        account =>
            account.authenticationType === "TEMPORARY_CREDENTIALS"
    ).length;

    const filteredAccounts = accounts.filter(account => {

        const matchesSearch = [

            account.accountName,

            account.accountNumber,

            account.defaultRegion,

            account.principalArn,

            account.authenticationType,

        ]
            .join(" ")
            .toLowerCase()
            .includes(search.trim().toLowerCase());

        if (!matchesSearch) return false;

        switch (filter) {

            case "verified":
                return isVerified(account);

            case "unverified":
                return !isVerified(account);

            case "temporary":
                return account.authenticationType ===
                    "TEMPORARY_CREDENTIALS";

            default:
                return true;
        }
    });

    const selectFilter = (value: AccountFilter) => {

        setSearch("");

        setFilter(value);
    };

    const filters: {
        value: AccountFilter;
        label: string;
    }[] = [

        { value: "all", label: "All Accounts" },

        { value: "verified", label: "Verified" },

        { value: "unverified", label: "Unverified" },

        { value: "temporary", label: "Temporary Credentials" },
    ];

    return (

        <div className="min-w-0 space-y-6">

            <AppPageHeader
                title="AWS Accounts"
                subtitle="Manage registered Amazon Web Services accounts"
                icon={<Cloud className="size-5" />}
                actions={

                    <div className="flex flex-wrap items-center gap-2">

                        <Button
                            variant="outline"
                            disabled={isFetching}
                            onClick={() => void refetch()}
                            className="gap-2"
                        >

                            <RefreshCw
                                className={`size-4 ${
                                    isFetching ? "animate-spin" : ""
                                }`}
                            />

                            Refresh

                        </Button>

                        <SyncAwsAccountsButton />

                        <Button
                            onClick={() => setOpen(true)}
                            className="gap-2"
                        >

                            <Plus className="size-4" />

                            Register Account

                        </Button>

                    </div>
                }
            />

            <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <AppStatCard
                    title="Registered Accounts"
                    value={accounts.length}
                    icon={<Cloud />}
                    color="blue"
                    description="Connected AWS accounts"
                    loading={isLoading}
                    fetching={isFetching}
                    error={isError}
                    onClick={() => selectFilter("all")}
                />

                <AppStatCard
                    title="Verified Accounts"
                    value={verifiedCount}
                    icon={<ShieldCheck />}
                    color="green"
                    description="Last verified credentials"
                    loading={isLoading}
                    error={isError}
                    onClick={() => selectFilter("verified")}
                />

                <AppStatCard
                    title="Unverified Accounts"
                    value={accounts.length - verifiedCount}
                    icon={<ShieldAlert />}
                    color="amber"
                    description="Accounts requiring attention"
                    loading={isLoading}
                    error={isError}
                    onClick={() => selectFilter("unverified")}
                />

                <AppStatCard
                    title="Temporary Credentials"
                    value={temporaryCount}
                    icon={<KeyRound />}
                    color="violet"
                    description="Accounts using session tokens"
                    loading={isLoading}
                    error={isError}
                    onClick={() => selectFilter("temporary")}
                />

            </div>

            <Card className="min-w-0 gap-0 rounded-xl py-0 shadow-sm">

                <CardContent className="space-y-3 p-4">

                    <div className="flex flex-wrap items-center justify-between gap-3">

                        <div className="flex flex-wrap gap-1.5">

                            {filters.map(item => (

                                <Button
                                    key={item.value}
                                    variant={
                                        filter === item.value
                                            ? "secondary"
                                            : "ghost"
                                    }
                                    size="sm"
                                    aria-pressed={filter === item.value}
                                    className="h-8 text-xs"
                                    onClick={() => setFilter(item.value)}
                                >
                                    {item.label}
                                </Button>

                            ))}

                        </div>

                        <div className="relative w-full lg:max-w-xs">

                            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                            <Input
                                placeholder="Search AWS accounts..."
                                className="h-9 pl-9 pr-9"
                                value={search}
                                onChange={event =>
                                    setSearch(event.target.value)
                                }
                            />

                            {search && (

                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="absolute right-1 top-1/2 size-7 -translate-y-1/2"
                                    aria-label="Clear search"
                                    onClick={() => setSearch("")}
                                >
                                    <X className="size-3.5" />
                                </Button>

                            )}

                        </div>

                    </div>

                    <div className="border-t pt-3 text-xs text-muted-foreground">

                        {isLoading
                            ? "Loading accounts..."
                            : isError
                                ? "Accounts unavailable"
                                : `Showing ${filteredAccounts.length} of ${accounts.length} accounts`}

                    </div>

                </CardContent>

            </Card>

            {isLoading && (

                <div className="flex justify-center py-16">

                    <Loader2 className="size-7 animate-spin text-muted-foreground" />

                </div>

            )}

            {!isLoading && isError && (

                <Card>

                    <CardContent className="space-y-3 p-10 text-center">

                        <p className="text-sm text-destructive">
                            Unable to load AWS accounts
                        </p>

                        <Button
                            variant="outline"
                            onClick={() => void refetch()}
                        >
                            Retry
                        </Button>

                    </CardContent>

                </Card>

            )}

            {!isLoading &&
                !isError &&
                filteredAccounts.length === 0 && (

                    <Card className="border-dashed">

                        <CardContent className="flex flex-col items-center gap-3 p-10 text-center">

                            <Cloud className="size-10 text-muted-foreground" />

                            <h3 className="text-sm font-semibold">

                                {accounts.length === 0
                                    ? "No AWS Accounts Registered"
                                    : "No Matching Accounts"}

                            </h3>

                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {

                                    if (accounts.length === 0) {

                                        setOpen(true);

                                    } else {

                                        selectFilter("all");
                                    }
                                }}
                            >

                                {accounts.length === 0
                                    ? "Register Account"
                                    : "Clear Filters"}

                            </Button>

                        </CardContent>

                    </Card>

                )}

            {!isLoading && !isError && (

                <div className="grid min-w-0 auto-rows-fr grid-cols-1 items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">

                    {filteredAccounts.map(account => (

                        <AwsAccountCard
                            key={account.id}
                            account={account}
                        />

                    ))}

                </div>

            )}

            <AwsAccountFormModal
                open={open}
                onClose={() => setOpen(false)}
                onSuccess={() => {

                    dispatch(
                        awsAccountApi.util.invalidateTags([
                            "AwsAccount",
                        ])
                    );

                    selectFilter("all");
                }}
            />

        </div>
    );
}