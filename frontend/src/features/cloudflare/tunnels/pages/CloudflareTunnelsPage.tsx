import {
    useMemo,
    useState,
} from "react";

import {
    useNavigate,
    useSearchParams,
} from "react-router-dom";

import {
    Network,
    Plus,
    Search,
    RefreshCw,
    Activity,
    AlertTriangle,
    CircleOff,
    AlertCircle,
    Loader2,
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
    useGetCloudflareTunnelsQuery,
    useGetCloudflareTunnelsByAccountQuery,
    useSyncCloudflareTunnelsMutation,
} from "../api/cloudflareTunnelApi";

import {
    TunnelCard,
} from "../components/TunnelCard";

import {
    CreateTunnelModal,
} from "../components/CreateTunnelModal";

import {
    SyncTunnelsButton,
} from "../components/SyncTunnelsButton";

interface StatCardProps {
    label: string;
    value: number;
    icon: typeof Network;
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

export default function CloudflareTunnelsPage() {

    const navigate = useNavigate();

    const [searchParams, setSearchParams] =
        useSearchParams();

    const selectedAccount =
        searchParams.get("accountId") || "all";

    const [search, setSearch] =
        useState("");

    const [statusFilter, setStatusFilter] =
        useState("all");

    const [createOpen, setCreateOpen] =
        useState(false);

    const [syncingAll, setSyncingAll] =
        useState(false);

    const accountsQuery =
        useGetCloudflareAccountsQuery();

    const accounts = accountsQuery.data ?? [];

    const allTunnels = useGetCloudflareTunnelsQuery(
        undefined,
        {
            skip: selectedAccount !== "all",
        }
    );

    const accountTunnels =
        useGetCloudflareTunnelsByAccountQuery(
            selectedAccount,
            {
                skip: selectedAccount === "all",
            }
        );

    const activeQuery =
        selectedAccount === "all"
            ? allTunnels
            : accountTunnels;

    const tunnels = activeQuery.currentData ?? [];

    const [
        syncTunnels,
    ] = useSyncCloudflareTunnelsMutation();

    const accountNames = useMemo(
        () => new Map(
            accounts.map((account) => [
                account.accountId,
                account.name,
            ])
        ),
        [accounts]
    );

    const filteredTunnels = useMemo(() => {

        const keyword = search.trim().toLowerCase();

        return tunnels.filter((tunnel) => {

            const matchesSearch =
                !keyword ||
                tunnel.name.toLowerCase().includes(keyword) ||
                tunnel.tunnelId.toLowerCase().includes(keyword) ||
                (
                    accountNames.get(tunnel.accountId) ?? ""
                ).toLowerCase().includes(keyword);

            const matchesStatus =
                statusFilter === "all" ||
                tunnel.status?.toLowerCase() === statusFilter;

            return matchesSearch && matchesStatus;

        });

    }, [tunnels, search, statusFilter, accountNames]);

    const stats = useMemo(() => ({

        total: tunnels.length,

        healthy: tunnels.filter(
            (tunnel) => tunnel.status === "healthy"
        ).length,

        degraded: tunnels.filter(
            (tunnel) => tunnel.status === "degraded"
        ).length,

        unavailable: tunnels.filter(
            (tunnel) =>
                tunnel.status === "down" ||
                tunnel.status === "inactive"
        ).length,

    }), [tunnels]);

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

        if (syncingAll) {
            return;
        }

        setSyncingAll(true);

        let success = 0;
        let failed = 0;

        try {

            for (const account of accounts) {

                try {

                    await syncTunnels({

                        accountId: account.accountId,
                        removeMissing: false,

                    }).unwrap();

                    success++;

                } catch {

                    failed++;
                }
            }

            if (failed) {

                toast.warning(
                    `Synchronization completed: `
                    + `${success} successful, ${failed} failed`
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
                title="Cloudflare Tunnels"
                subtitle="Manage secure connections to your infrastructure"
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

                            <SyncTunnelsButton
                                accountId={selectedAccount}
                                disabled={syncingAll}
                            />

                        )}

                        <Button
                            disabled={accounts.length === 0}
                            onClick={() => setCreateOpen(true)}
                        >

                            <Plus className="size-4" />

                            Create Tunnel

                        </Button>

                    </div>
                }
            />

            {/* STATISTICS */}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <StatCard
                    label="Total Tunnels"
                    value={stats.total}
                    icon={Network}
                    color="text-orange-500"
                />

                <StatCard
                    label="Healthy"
                    value={stats.healthy}
                    icon={Activity}
                    color="text-green-500"
                />

                <StatCard
                    label="Degraded"
                    value={stats.degraded}
                    icon={AlertTriangle}
                    color="text-amber-500"
                />

                <StatCard
                    label="Down / Inactive"
                    value={stats.unavailable}
                    icon={CircleOff}
                    color="text-red-500"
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
                        placeholder="Search tunnels..."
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

                        <SelectItem value="healthy">
                            Healthy
                        </SelectItem>

                        <SelectItem value="degraded">
                            Degraded
                        </SelectItem>

                        <SelectItem value="down">
                            Down
                        </SelectItem>

                        <SelectItem value="inactive">
                            Inactive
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

                Showing {filteredTunnels.length} of {tunnels.length} tunnels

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
                            Unable to load tunnels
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

            ) : filteredTunnels.length === 0 ? (

                <Card>

                    <CardContent className="flex flex-col items-center py-14">

                        <Network className="size-12 text-muted-foreground" />

                        <h3 className="mt-4 font-semibold">

                            {tunnels.length
                                ? "No matching tunnels"
                                : "No tunnels available"
                            }

                        </h3>

                        <p className="mt-2 text-sm text-muted-foreground">

                            {tunnels.length
                                ? "Try changing the search filters."
                                : "Synchronize an account or create a tunnel."
                            }

                        </p>

                        {!tunnels.length && (

                            <Button
                                className="mt-4"
                                disabled={accounts.length === 0}
                                onClick={() => setCreateOpen(true)}
                            >

                                <Plus className="size-4" />

                                Create Tunnel

                            </Button>

                        )}

                    </CardContent>

                </Card>

            ) : (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {filteredTunnels.map((tunnel) => (

                        <TunnelCard
                            key={`${tunnel.accountId}:${tunnel.tunnelId}`}
                            tunnel={tunnel}
                            accountName={
                                accountNames.get(tunnel.accountId)
                            }
                        />

                    ))}

                </div>

            )}

            <CreateTunnelModal
                open={createOpen}
                onOpenChange={setCreateOpen}
                accountId={
                    selectedAccount === "all"
                        ? undefined
                        : selectedAccount
                }
                onCreated={(tunnel) =>
                    navigate(
                        `/cloudflare/tunnels/`
                        + `${encodeURIComponent(tunnel.accountId)}/`
                        + encodeURIComponent(tunnel.tunnelId)
                    )
                }
            />

        </div>
    );
}