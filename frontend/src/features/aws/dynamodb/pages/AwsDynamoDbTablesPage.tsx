import { useMemo, useState } from "react";

import {
    Database,
    CheckCircle2,
    HardDrive,
    Layers,
    Plus,
    RefreshCw,
    Search,
} from "lucide-react";

import { useSearchParams } from "react-router-dom";

import AppPageHeader from "@/components/common/AppPageHeader";
import AppStatCard from "@/components/common/AppStatCard";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
    useGetAwsAccountsQuery,
} from "../../accounts/api/awsAccountApi";

import {
    useGetAwsDynamoDbTablesQuery,
} from "../api/awsDynamoDbApi";

import AwsDynamoDbTableCard from "../components/AwsDynamoDbTableCard";
import AwsDynamoDbTableFormModal from "../components/AwsDynamoDbTableFormModal";
import SyncAwsDynamoDbButton from "../components/SyncAwsDynamoDbButton";

import { formatBytes } from "../utils/dynamoDbUtils";

const filterClass = `
    h-9 w-full min-w-0 rounded-md
    border border-input bg-background
    px-3 text-sm
`;

export default function AwsDynamoDbTablesPage() {

    const [searchParams, setSearchParams] =
        useSearchParams();

    const accountFilter =
        searchParams.get("accountId") ?? "all";

    const regionFilter =
        searchParams.get("region") ?? "all";

    const [statusFilter, setStatusFilter] =
        useState("all");

    const [billingFilter, setBillingFilter] =
        useState("all");

    const [search, setSearch] = useState("");

    const [createOpen, setCreateOpen] = useState(false);

    const {
        data: accounts = [],
    } = useGetAwsAccountsQuery();

    const {
        data: tables = [],
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetAwsDynamoDbTablesQuery();

    const accountNames = useMemo(
        () => new Map(
            accounts.map(account => [
                account.id,
                account.accountName,
            ])
        ),
        [accounts]
    );

    const regions = useMemo(
        () => [...new Set(
            tables
                .filter(table =>
                    accountFilter === "all" ||
                    String(table.accountId) === accountFilter
                )
                .map(table => table.region)
        )].sort(),
        [tables, accountFilter]
    );

    const filtered = useMemo(() => {

        const query = search.trim().toLowerCase();

        return tables.filter(table => {

            if (
                accountFilter !== "all" &&
                String(table.accountId) !== accountFilter
            ) return false;

            if (
                regionFilter !== "all" &&
                table.region !== regionFilter
            ) return false;

            if (
                statusFilter !== "all" &&
                table.tableStatus !== statusFilter
            ) return false;

            if (
                billingFilter !== "all" &&
                table.billingMode !== billingFilter
            ) return false;

            return !query || [

                table.tableName,

                table.tableArn,

                table.partitionKey,

                table.sortKey,

                table.region,

                accountNames.get(table.accountId),

            ].some(value =>
                value?.toLowerCase().includes(query)
            );
        });

    }, [
        tables,
        accountFilter,
        regionFilter,
        statusFilter,
        billingFilter,
        search,
        accountNames,
    ]);

    const activeCount = filtered.filter(
        table => table.tableStatus === "ACTIVE"
    ).length;

    const totalItems = filtered.reduce(
        (total, table) => total + (table.itemCount ?? 0),
        0
    );

    const totalStorage = filtered.reduce(
        (total, table) => total + (table.tableSizeBytes ?? 0),
        0
    );

    const updateFilter = (
        key: string,
        value: string
    ) => {

        const params = new URLSearchParams(searchParams);

        if (value === "all") {
            params.delete(key);
        } else {
            params.set(key, value);
        }

        if (key === "accountId") {
            params.delete("region");
        }

        setSearchParams(params);
    };

    return (

        <div className="min-w-0 space-y-5">

            <AppPageHeader
                title="DynamoDB Tables"
                subtitle="Manage DynamoDB across AWS accounts and regions."
                icon={<Database className="size-5" />}
                actions={

                    <div className="flex flex-wrap gap-2">

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => refetch()}
                            disabled={isFetching}
                            className="gap-2"
                        >

                            <RefreshCw
                                className={`size-3.5 ${isFetching ? "animate-spin" : ""}`}
                            />

                            Refresh

                        </Button>

                        {/* Global sync is independent of filters */}

                        <SyncAwsDynamoDbButton />

                        <Button
                            size="sm"
                            className="gap-2"
                            onClick={() => setCreateOpen(true)}
                        >

                            <Plus className="size-4" />

                            Create Table

                        </Button>

                    </div>
                }
            />

            {/* STATISTICS */}

            <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

                <AppStatCard
                    title="Total Tables"
                    value={filtered.length}
                    icon={<Database className="size-5" />}
                    color="violet"
                    loading={isLoading}
                />

                <AppStatCard
                    title="Active Tables"
                    value={activeCount}
                    icon={<CheckCircle2 className="size-5" />}
                    color="green"
                    loading={isLoading}
                />

                <AppStatCard
                    title="Approx. Items"
                    value={totalItems.toLocaleString()}
                    icon={<Layers className="size-5" />}
                    color="blue"
                    loading={isLoading}
                />

                <AppStatCard
                    title="Total Storage"
                    value={formatBytes(totalStorage)}
                    icon={<HardDrive className="size-5" />}
                    color="cyan"
                    loading={isLoading}
                />

            </div>

            {/* FILTERS */}

            <div className="grid min-w-0 grid-cols-1 gap-3 rounded-xl border bg-card p-3 sm:grid-cols-2 xl:grid-cols-5">

                <select
                    aria-label="Filter by account"
                    className={filterClass}
                    value={accountFilter}
                    onChange={event =>
                        updateFilter("accountId", event.target.value)
                    }
                >

                    <option value="all">All Accounts</option>

                    {accounts.map(account => (

                        <option
                            key={account.id}
                            value={account.id}
                        >
                            {account.accountName}
                        </option>

                    ))}

                </select>

                <select
                    aria-label="Filter by region"
                    className={filterClass}
                    value={regionFilter}
                    onChange={event =>
                        updateFilter("region", event.target.value)
                    }
                >

                    <option value="all">All Regions</option>

                    {regions.map(region => (

                        <option key={region} value={region}>
                            {region}
                        </option>

                    ))}

                </select>

                <select
                    aria-label="Filter by status"
                    className={filterClass}
                    value={statusFilter}
                    onChange={event =>
                        setStatusFilter(event.target.value)
                    }
                >
                    <option value="all">All Status</option>
                    <option value="ACTIVE">Active</option>
                    <option value="CREATING">Creating</option>
                    <option value="UPDATING">Updating</option>
                    <option value="DELETING">Deleting</option>
                </select>

                <select
                    aria-label="Filter by billing mode"
                    className={filterClass}
                    value={billingFilter}
                    onChange={event =>
                        setBillingFilter(event.target.value)
                    }
                >
                    <option value="all">All Billing Modes</option>
                    <option value="PAY_PER_REQUEST">On-demand</option>
                    <option value="PROVISIONED">Provisioned</option>
                </select>

                <div className="relative min-w-0">

                    <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                        placeholder="Search tables..."
                        className="h-9 pl-9"
                        value={search}
                        onChange={event =>
                            setSearch(event.target.value)
                        }
                    />

                </div>

            </div>

            {/* RESULT COUNT */}

            <p className="text-xs text-muted-foreground">
                Showing {filtered.length} of {tables.length} tables
            </p>

            {/* CONTENT */}

            {isError ? (

                <div className="rounded-xl border border-destructive/20 p-8 text-center">

                    <p className="text-sm text-destructive">
                        Unable to load DynamoDB tables.
                    </p>

                    <Button
                        variant="outline"
                        className="mt-3"
                        onClick={() => refetch()}
                    >
                        Retry
                    </Button>

                </div>

            ) : isLoading ? (

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {Array.from({ length: 6 }).map((_, index) => (

                        <div
                            key={index}
                            className="h-72 animate-pulse rounded-xl border bg-muted/30"
                        />

                    ))}

                </div>

            ) : filtered.length === 0 ? (

                <div className="rounded-xl border border-dashed p-12 text-center">

                    <Database className="mx-auto size-10 text-muted-foreground" />

                    <h3 className="mt-4 text-sm font-semibold">
                        No DynamoDB tables found
                    </h3>

                    <p className="mt-2 text-xs text-muted-foreground">
                        Synchronize your AWS accounts or create a new table.
                    </p>

                    <div className="mt-4 flex flex-wrap justify-center gap-2">

                        <SyncAwsDynamoDbButton />

                        <Button
                            onClick={() => setCreateOpen(true)}
                            size="sm"
                        >
                            Create Table
                        </Button>

                    </div>

                </div>

            ) : (

                <div className="grid min-w-0 auto-rows-fr grid-cols-1 items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">

                    {filtered.map(table => (

                        <AwsDynamoDbTableCard
                            key={`${table.accountId}-${table.region}-${table.tableName}`}
                            table={table}
                            accountName={accountNames.get(table.accountId)}
                        />

                    ))}

                </div>

            )}

            <AwsDynamoDbTableFormModal
                open={createOpen}
                defaultAccountId={
                    accountFilter !== "all"
                        ? Number(accountFilter)
                        : undefined
                }
                defaultRegion={
                    regionFilter !== "all"
                        ? regionFilter
                        : undefined
                }
                onClose={() => setCreateOpen(false)}
            />

        </div>
    );
}