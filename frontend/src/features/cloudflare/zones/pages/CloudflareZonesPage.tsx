import { useMemo, useState } from "react";

import {
    useNavigate,
    useSearchParams,
} from "react-router-dom";

import {
    Globe,
    Plus,
    Search,
    RefreshCw,
    CheckCircle2,
    Clock,
    PauseCircle,
    AlertCircle,
    Loader2,
    type LucideIcon,
} from "lucide-react";

import { toast } from "sonner";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Card,
    CardContent,
} from "@/components/ui/card";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    useGetCloudflareAccountsQuery,
} from "../../accounts/api/cloudflareAccountApi";

import {
    useGetCloudflareZonesQuery,
    useGetCloudflareZonesByAccountQuery,
    useSyncCloudflareZonesMutation,
} from "../api/cloudflareZoneApi";

import { ZoneCard } from "../components/ZoneCard";
import { CreateZoneModal } from "../components/CreateZoneModal";
import { SyncZonesButton } from "../components/SyncZonesButton";

interface StatCardProps {

    label: string;

    value: number;

    icon: LucideIcon;

    color: string;
}

function StatCard({
    label,
    value,
    icon: Icon,
    color,
}: StatCardProps) {

    return (
        <Card className="gap-0 py-0">

            <CardContent className="flex items-center justify-between p-4">

                <div>

                    <p className="text-sm text-muted-foreground">
                        {label}
                    </p>

                    <p className="mt-1 text-2xl font-semibold">
                        {value}
                    </p>

                </div>

                <Icon className={`size-7 ${color}`} />

            </CardContent>

        </Card>
    );
}

export default function CloudflareZonesPage() {

    const navigate = useNavigate();

    const [searchParams, setSearchParams] =
        useSearchParams();

    const selectedAccount =
        searchParams.get("accountId") || "all";

    const [search, setSearch] =
        useState("");

    const [statusFilter, setStatusFilter] =
        useState("all");

    const [typeFilter, setTypeFilter] =
        useState("all");

    const [createOpen, setCreateOpen] =
        useState(false);

    const [syncingAll, setSyncingAll] =
        useState(false);

    const accountsQuery =
        useGetCloudflareAccountsQuery();

    const accounts = accountsQuery.data ?? [];

    const allZones =
        useGetCloudflareZonesQuery(undefined, {

            skip: selectedAccount !== "all",

        });

    const accountZones =
        useGetCloudflareZonesByAccountQuery(
            selectedAccount,
            {
                skip: selectedAccount === "all",
            }
        );

    const activeQuery =
        selectedAccount === "all"
            ? allZones
            : accountZones;

    const zones = activeQuery.currentData ?? [];

    const [syncZones] =
        useSyncCloudflareZonesMutation();

    const accountNames = useMemo(

        () => new Map(
            accounts.map((account) => [
                account.accountId,
                account.name,
            ])
        ),

        [accounts]

    );

    const filteredZones = useMemo(() => {

        const keyword = search.trim().toLowerCase();

        return zones.filter((zone) => {

            const matchesSearch =

                !keyword ||

                zone.name.toLowerCase().includes(keyword) ||

                zone.zoneId.toLowerCase().includes(keyword) ||

                (
                    accountNames.get(zone.accountId)
                    ?? zone.accountName
                    ?? ""
                ).toLowerCase().includes(keyword);

            const matchesStatus =

                statusFilter === "all" ||

                (
                    statusFilter === "paused"
                        ? zone.paused === true
                        : zone.status === statusFilter
                );

            const matchesType =

                typeFilter === "all" ||

                zone.type === typeFilter;

            return matchesSearch
                && matchesStatus
                && matchesType;

        });

    }, [
        zones,
        search,
        statusFilter,
        typeFilter,
        accountNames,
    ]);

    const stats = useMemo(() => ({

        total: zones.length,

        active: zones.filter(
            (zone) =>
                zone.status === "active" &&
                zone.paused !== true
        ).length,

        pending: zones.filter(
            (zone) =>
                zone.status === "pending" ||
                zone.status === "initializing"
        ).length,

        paused: zones.filter(
            (zone) => zone.paused === true
        ).length,

    }), [zones]);

    const changeAccount = (value: string) => {

        setSearchParams((previous) => {

            const next = new URLSearchParams(previous);

            if (value === "all") {

                next.delete("accountId");

            } else {

                next.set("accountId", value);
            }

            return next;
        });
    };

    const handleSyncAll = async () => {

        if (syncingAll) return;

        setSyncingAll(true);

        let success = 0;
        let failed = 0;

        try {

            for (const account of accounts) {

                try {

                    await syncZones({

                        accountId: account.accountId,

                        removeMissing: false,

                    }).unwrap();

                    success++;

                } catch {

                    failed++;
                }
            }

            if (failed > 0) {

                toast.warning(
                    `${success} accounts synchronized, `
                    + `${failed} failed`
                );

            } else {

                toast.success(
                    `${success} accounts synchronized`
                );
            }

        } finally {

            setSyncingAll(false);
        }
    };

    return (
        <div className="space-y-6">

            <AppPageHeader
                title="Cloudflare Zones"
                subtitle="Manage domains, nameservers and zone configuration"
                actions={

                    <div className="flex flex-wrap gap-2">

                        <Button
                            variant="outline"
                            disabled={
                                activeQuery.isFetching ||
                                activeQuery.isUninitialized
                            }
                            onClick={() => activeQuery.refetch()}
                        >

                            <RefreshCw
                                className={
                                    activeQuery.isFetching
                                        ? "size-4 animate-spin"
                                        : "size-4"
                                }
                            />

                            Refresh

                        </Button>

                        {selectedAccount === "all" ? (

                            <Button
                                variant="outline"
                                disabled={
                                    syncingAll ||
                                    accounts.length === 0
                                }
                                onClick={handleSyncAll}
                            >

                                {syncingAll
                                    ? <Loader2 className="size-4 animate-spin" />
                                    : <RefreshCw className="size-4" />
                                }

                                Sync All Accounts

                            </Button>

                        ) : (

                            <SyncZonesButton
                                accountId={selectedAccount}
                                disabled={syncingAll}
                            />

                        )}

                        <Button
                            disabled={accounts.length === 0}
                            onClick={() => setCreateOpen(true)}
                        >

                            <Plus className="size-4" />

                            Add Zone

                        </Button>

                    </div>

                }
            />

            {/* STATISTICS */}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <StatCard
                    label="Total Zones"
                    value={stats.total}
                    icon={Globe}
                    color="text-orange-500"
                />

                <StatCard
                    label="Active"
                    value={stats.active}
                    icon={CheckCircle2}
                    color="text-green-500"
                />

                <StatCard
                    label="Pending / Initializing"
                    value={stats.pending}
                    icon={Clock}
                    color="text-amber-500"
                />

                <StatCard
                    label="Paused"
                    value={stats.paused}
                    icon={PauseCircle}
                    color="text-slate-500"
                />

            </div>

            {/* FILTERS */}

            <div className="flex flex-wrap items-center gap-3">

                <div className="relative min-w-[200px] flex-1">

                    <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                        placeholder="Search domains..."
                        className="pl-9"
                    />

                </div>

                <Select
                    value={selectedAccount}
                    onValueChange={changeAccount}
                >

                    <SelectTrigger className="w-[220px]">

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
                                {account.name}
                            </SelectItem>

                        ))}

                    </SelectContent>

                </Select>

                <Select
                    value={statusFilter}
                    onValueChange={setStatusFilter}
                >

                    <SelectTrigger className="w-[160px]">
                        <SelectValue />
                    </SelectTrigger>

                    <SelectContent>

                        <SelectItem value="all">
                            All Statuses
                        </SelectItem>

                        <SelectItem value="active">
                            Active
                        </SelectItem>

                        <SelectItem value="pending">
                            Pending
                        </SelectItem>

                        <SelectItem value="initializing">
                            Initializing
                        </SelectItem>

                        <SelectItem value="paused">
                            Paused
                        </SelectItem>

                        <SelectItem value="moved">
                            Moved
                        </SelectItem>

                        <SelectItem value="deactivated">
                            Deactivated
                        </SelectItem>

                    </SelectContent>

                </Select>

                <Select
                    value={typeFilter}
                    onValueChange={setTypeFilter}
                >

                    <SelectTrigger className="w-[160px]">
                        <SelectValue />
                    </SelectTrigger>

                    <SelectContent>

                        <SelectItem value="all">
                            All Types
                        </SelectItem>

                        <SelectItem value="full">
                            Full
                        </SelectItem>

                        <SelectItem value="partial">
                            Partial
                        </SelectItem>

                        <SelectItem value="secondary">
                            Secondary
                        </SelectItem>

                        <SelectItem value="internal">
                            Internal
                        </SelectItem>

                    </SelectContent>

                </Select>

            </div>

            {accountsQuery.isError && (

                <p className="text-sm text-destructive">

                    Unable to load Cloudflare accounts.

                </p>

            )}

            <p className="text-sm text-muted-foreground">

                Showing {filteredZones.length} of {zones.length} zones

            </p>

            {/* CONTENT */}

            {activeQuery.isFetching && !activeQuery.currentData ? (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {Array.from({ length: 6 }, (_, index) => (

                        <Skeleton
                            key={index}
                            className="h-64"
                        />

                    ))}

                </div>

            ) : activeQuery.isError ? (

                <Card>

                    <CardContent className="flex flex-col items-center py-12">

                        <AlertCircle className="size-10 text-destructive" />

                        <h3 className="mt-4 font-semibold">
                            Unable to load zones
                        </h3>

                        <Button
                            variant="outline"
                            className="mt-4"
                            onClick={() => activeQuery.refetch()}
                        >
                            Retry
                        </Button>

                    </CardContent>

                </Card>

            ) : filteredZones.length === 0 ? (

                <Card>

                    <CardContent className="flex flex-col items-center py-14">

                        <Globe className="size-12 text-muted-foreground" />

                        <h3 className="mt-4 font-semibold">

                            {zones.length
                                ? "No matching zones"
                                : "No zones available"
                            }

                        </h3>

                        <p className="mt-2 text-sm text-muted-foreground">

                            {zones.length
                                ? "Try changing the filters."
                                : "Synchronize an account or add a domain."
                            }

                        </p>

                        {!zones.length && (

                            <Button
                                className="mt-4"
                                disabled={accounts.length === 0}
                                onClick={() => setCreateOpen(true)}
                            >

                                <Plus className="size-4" />

                                Add Zone

                            </Button>

                        )}

                    </CardContent>

                </Card>

            ) : (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {filteredZones.map((zone) => (

                        <ZoneCard
                            key={`${zone.accountId}:${zone.zoneId}`}
                            zone={zone}
                            accountName={
                                accountNames.get(zone.accountId)
                            }
                        />

                    ))}

                </div>

            )}

            <CreateZoneModal
                open={createOpen}
                onOpenChange={setCreateOpen}
                accountId={
                    selectedAccount === "all"
                        ? undefined
                        : selectedAccount
                }
                onCreated={(zone) =>
                    navigate(
                        `/cloudflare/zones/`
                        + `${encodeURIComponent(zone.accountId)}/`
                        + encodeURIComponent(zone.zoneId)
                    )
                }
            />

        </div>
    );
}