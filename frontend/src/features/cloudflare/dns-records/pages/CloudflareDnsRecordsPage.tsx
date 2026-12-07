import {
    useMemo,
    useState,
} from "react";

import {
    useSearchParams,
} from "react-router-dom";

import {
    Server,
    Globe,
    Cloud,
    CloudOff,
    Network,
    Plus,
    Search,
    RefreshCw,
    Trash2,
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
} from "../../zones/api/cloudflareZoneApi";

import {
    useGetCloudflareDnsRecordsQuery,
    useGetCloudflareDnsRecordsByAccountQuery,
    useGetCloudflareDnsRecordsByZoneQuery,
    useSyncCloudflareDnsRecordsMutation,
} from "../api/cloudflareDnsRecordApi";

import {
    DNS_RECORD_TYPES,
    type DnsProxyFilter,
} from "../types/dns-record.types";

import {
    getDnsRecordKey,
    getDnsRecordContent,
    isTunnelDnsRecord,
} from "../utils/dns-record.utils";

import { DnsRecordsTable } from "../components/DnsRecordsTable";
import { CreateDnsRecordModal } from "../components/CreateDnsRecordModal";
import { CreateTunnelDnsModal } from "../components/CreateTunnelDnsModal";
import { SyncDnsRecordsButton } from "../components/SyncDnsRecordsButton";
import { BulkDeleteDnsRecordsModal } from "../components/BulkDeleteDnsRecordsModal";

interface StatCardProps {

    title: string;

    value: number;

    icon: LucideIcon;

    color: string;
}

function StatCard({

    title,

    value,

    icon: Icon,

    color,

}: StatCardProps) {

    return (

        <Card className="gap-0 py-0">

            <CardContent className="flex items-center justify-between p-4">

                <div>

                    <p className="text-sm text-muted-foreground">

                        {title}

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

export default function CloudflareDnsRecordsPage() {

    const [searchParams, setSearchParams] =
        useSearchParams();

    const accountId =
        searchParams.get("accountId") || "all";

    const zoneId =
        searchParams.get("zoneId") || "all";

    const [search, setSearch] = useState("");

    const [typeFilter, setTypeFilter] =
        useState("all");

    const [proxyFilter, setProxyFilter] =
        useState<DnsProxyFilter>("all");

    const [tunnelOnly, setTunnelOnly] =
        useState(false);

    const [selected, setSelected] =
        useState<Set<string>>(new Set());

    const [createOpen, setCreateOpen] =
        useState(false);

    const [tunnelOpen, setTunnelOpen] =
        useState(false);

    const [bulkDeleteOpen, setBulkDeleteOpen] =
        useState(false);

    const [syncingAll, setSyncingAll] =
        useState(false);

    const accountsQuery =
        useGetCloudflareAccountsQuery();

    const zonesQuery =
        useGetCloudflareZonesQuery();

    const accounts = accountsQuery.currentData ?? [];

    const zones = zonesQuery.currentData ?? [];

    const availableZones = zones.filter(
        (zone) =>
            accountId === "all"
            || zone.accountId === accountId
    );

    const selectedZone = zones.find(
        (zone) =>
            zone.zoneId === zoneId
            && zone.accountId === accountId
    );

    const zoneSelected =
        accountId !== "all"
        && zoneId !== "all";

    const allRecordsQuery =
        useGetCloudflareDnsRecordsQuery(undefined, {

            skip: accountId !== "all",

        });

    const accountRecordsQuery =
        useGetCloudflareDnsRecordsByAccountQuery(accountId, {

            skip:
                accountId === "all"
                || zoneSelected,

        });

    const zoneRecordsQuery =
        useGetCloudflareDnsRecordsByZoneQuery({

            accountId,

            zoneId,

        }, {

            skip: !zoneSelected,

        });

    const activeQuery = zoneSelected

        ? zoneRecordsQuery

        : accountId !== "all"

            ? accountRecordsQuery

            : allRecordsQuery;

    const records = activeQuery.currentData ?? [];

    const [syncRecords] =
        useSyncCloudflareDnsRecordsMutation();

    const zoneNames = useMemo(

        () => new Map(
            zones.map((zone) => [

                `${zone.accountId}:${zone.zoneId}`,

                zone.name,

            ])
        ),

        [zones]

    );

    const filteredRecords = useMemo(() => {

        const keyword = search.trim().toLowerCase();

        return records.filter((record) => {

            const matchesSearch =

                !keyword

                || record.name.toLowerCase().includes(keyword)

                || getDnsRecordContent(record)
                    .toLowerCase()
                    .includes(keyword)

                || record.recordId.toLowerCase().includes(keyword)

                || (record.comment ?? "")
                    .toLowerCase()
                    .includes(keyword)

                || (record.tags ?? []).some(
                    (tag) =>
                        tag.toLowerCase().includes(keyword)
                );

            const matchesType =

                typeFilter === "all"

                || record.type === typeFilter;

            const matchesProxy =

                proxyFilter === "all"

                || (
                    proxyFilter === "proxied"
                        ? record.proxied === true
                        : record.proxied === false
                );

            const matchesTunnel =

                !tunnelOnly

                || isTunnelDnsRecord(record);

            return matchesSearch
                && matchesType
                && matchesProxy
                && matchesTunnel;

        });

    }, [
        records,
        search,
        typeFilter,
        proxyFilter,
        tunnelOnly,
    ]);

    const selectedRecords = filteredRecords.filter(
        (record) => selected.has(getDnsRecordKey(record))
    );

    const stats = {

        total: records.length,

        proxied: records.filter(
            (record) => record.proxied === true
        ).length,

        dnsOnly: records.filter(
            (record) => record.proxied === false
        ).length,

        tunnels: records.filter(
            isTunnelDnsRecord
        ).length,

    };

    const changeAccount = (value: string) => {

        setSelected(new Set());

        setSearchParams((previous) => {

            const next = new URLSearchParams(previous);

            next.delete("zoneId");

            if (value === "all") {

                next.delete("accountId");

            } else {

                next.set("accountId", value);
            }

            return next;
        });
    };

    const changeZone = (value: string) => {

        setSelected(new Set());

        setSearchParams((previous) => {

            const next = new URLSearchParams(previous);

            if (value === "all") {

                next.delete("zoneId");

            } else {

                const zone = availableZones.find(
                    (item) =>
                        `${item.accountId}:${item.zoneId}` === value
                );

                if (zone) {

                    next.set("accountId", zone.accountId);

                    next.set("zoneId", zone.zoneId);
                }
            }

            return next;
        });
    };

    const handleSyncAll = async () => {

        if (syncingAll || !availableZones.length) return;

        setSyncingAll(true);

        let success = 0;

        let failed = 0;

        try {

            for (const zone of availableZones) {

                try {

                    await syncRecords({

                        accountId: zone.accountId,

                        zoneId: zone.zoneId,

                        removeMissing: false,

                    }).unwrap();

                    success++;

                } catch {

                    failed++;
                }
            }

            if (failed > 0) {

                toast.warning(
                    `${success} zones synchronized, ${failed} failed`
                );

            } else {

                toast.success(
                    `${success} zones synchronized`
                );
            }

        } finally {

            setSyncingAll(false);
        }
    };

    return (

        <div className="space-y-6">

            {/* PAGE HEADER */}

            <AppPageHeader
                title="Cloudflare DNS Records"
                subtitle="Manage DNS, proxy settings and tunnel hostnames"
                actions={

                    <div className="flex flex-wrap gap-2">

                        <Button
                            variant="outline"
                            disabled={
                                activeQuery.isFetching
                                || activeQuery.isUninitialized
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

                        {selectedZone ? (

                            <SyncDnsRecordsButton
                                accountId={selectedZone.accountId}
                                zoneId={selectedZone.zoneId}
                                disabled={syncingAll}
                            />

                        ) : (

                            <Button
                                variant="outline"
                                disabled={
                                    syncingAll
                                    || availableZones.length === 0
                                }
                                onClick={handleSyncAll}
                            >

                                {syncingAll
                                    ? <Loader2 className="size-4 animate-spin" />
                                    : <RefreshCw className="size-4" />
                                }

                                Sync All Zones

                            </Button>

                        )}

                        <Button
                            variant="outline"
                            disabled={!selectedZone}
                            onClick={() => setTunnelOpen(true)}
                        >

                            <Network className="size-4" />

                            Connect Tunnel

                        </Button>

                        <Button
                            disabled={!selectedZone}
                            onClick={() => setCreateOpen(true)}
                        >

                            <Plus className="size-4" />

                            Add Record

                        </Button>

                    </div>

                }
            />

            {/* STATISTICS */}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <StatCard
                    title="Total Records"
                    value={stats.total}
                    icon={Server}
                    color="text-blue-500"
                />

                <StatCard
                    title="Proxied"
                    value={stats.proxied}
                    icon={Cloud}
                    color="text-orange-500"
                />

                <StatCard
                    title="DNS Only"
                    value={stats.dnsOnly}
                    icon={CloudOff}
                    color="text-slate-500"
                />

                <StatCard
                    title="Tunnel Records"
                    value={stats.tunnels}
                    icon={Network}
                    color="text-purple-500"
                />

            </div>

            {/* ACCOUNT AND ZONE FILTERS */}

            <Card>

                <CardContent className="space-y-4 p-4">

                    <div className="grid gap-3 sm:grid-cols-2">

                        <div className="space-y-2">

                            <p className="text-sm font-medium">

                                Cloudflare Account

                            </p>

                            <Select
                                value={accountId}
                                onValueChange={changeAccount}
                            >

                                <SelectTrigger className="w-full">

                                    <SelectValue />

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

                        </div>

                        <div className="space-y-2">

                            <p className="text-sm font-medium">

                                Zone / Domain

                            </p>

                            <Select
                                value={
                                    zoneSelected
                                        ? `${accountId}:${zoneId}`
                                        : "all"
                                }
                                onValueChange={changeZone}
                            >

                                <SelectTrigger className="w-full">

                                    <SelectValue />

                                </SelectTrigger>

                                <SelectContent>

                                    <SelectItem value="all">

                                        All Zones

                                    </SelectItem>

                                    {availableZones.map((zone) => (

                                        <SelectItem
                                            key={`${zone.accountId}:${zone.zoneId}`}
                                            value={`${zone.accountId}:${zone.zoneId}`}
                                        >

                                            {zone.name}

                                            {accountId === "all"
                                                ? ` — ${zone.accountName ?? zone.accountId}`
                                                : ""
                                            }

                                        </SelectItem>

                                    ))}

                                </SelectContent>

                            </Select>

                        </div>

                    </div>

                    {!selectedZone && (

                        <p className="text-xs text-muted-foreground">

                            Select a specific zone to create DNS records
                            or connect a Cloudflare tunnel.

                        </p>

                    )}

                    {selectedZone && (

                        <div className="flex items-center gap-2 rounded-lg bg-orange-500/5 p-3 text-sm">

                            <Globe className="size-4 text-orange-500" />

                            Managing DNS for:

                            <strong>{selectedZone.name}</strong>

                        </div>

                    )}

                    {(accountsQuery.isError || zonesQuery.isError) && (

                        <p className="text-sm text-destructive">

                            Unable to load accounts or zones.

                        </p>

                    )}

                </CardContent>

            </Card>

            {/* SEARCH AND RECORD FILTERS */}

            <div className="flex flex-wrap items-center gap-3">

                <div className="relative min-w-[220px] flex-1">

                    <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                        className="pl-9"
                        placeholder="Search name, content, comments..."
                        value={search}
                        onChange={(event) => {

                            setSearch(event.target.value);

                            setSelected(new Set());

                        }}
                    />

                </div>

                <Select
                    value={typeFilter}
                    onValueChange={(value) => {

                        setTypeFilter(value);

                        setSelected(new Set());

                    }}
                >

                    <SelectTrigger className="w-[150px]">

                        <SelectValue />

                    </SelectTrigger>

                    <SelectContent>

                        <SelectItem value="all">

                            All Types

                        </SelectItem>

                        {Array.from(new Set([

                            ...DNS_RECORD_TYPES,

                            ...records.map((record) => record.type),

                        ])).map((type) => (

                            <SelectItem
                                key={type}
                                value={type}
                            >

                                {type}

                            </SelectItem>

                        ))}

                    </SelectContent>

                </Select>

                <Select
                    value={proxyFilter}
                    onValueChange={(value) => {

                        setProxyFilter(value as DnsProxyFilter);

                        setSelected(new Set());

                    }}
                >

                    <SelectTrigger className="w-[160px]">

                        <SelectValue />

                    </SelectTrigger>

                    <SelectContent>

                        <SelectItem value="all">

                            All Proxy Status

                        </SelectItem>

                        <SelectItem value="proxied">

                            Proxied

                        </SelectItem>

                        <SelectItem value="dns-only">

                            DNS Only

                        </SelectItem>

                    </SelectContent>

                </Select>

                <Button
                    variant={tunnelOnly ? "default" : "outline"}
                    onClick={() => {

                        setTunnelOnly(!tunnelOnly);

                        setSelected(new Set());

                    }}
                >

                    <Network className="size-4" />

                    Tunnel Records

                </Button>

            </div>

            {/* SELECTION TOOLBAR */}

            <div className="flex flex-wrap items-center justify-between gap-3">

                <p className="text-sm text-muted-foreground">

                    Showing {filteredRecords.length} of {records.length} records

                </p>

                {selectedRecords.length > 0 && (

                    <div className="flex items-center gap-2">

                        <span className="text-sm">

                            {selectedRecords.length} selected

                        </span>

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelected(new Set())}
                        >

                            Clear

                        </Button>

                        <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => setBulkDeleteOpen(true)}
                        >

                            <Trash2 className="size-4" />

                            Delete Selected

                        </Button>

                    </div>

                )}

            </div>

            {/* TABLE */}

            {activeQuery.isFetching && !activeQuery.currentData ? (

                <div className="space-y-2">

                    {Array.from({ length: 8 }, (_, index) => (

                        <Skeleton
                            key={index}
                            className="h-12 w-full"
                        />

                    ))}

                </div>

            ) : activeQuery.isError ? (

                <Card>

                    <CardContent className="flex flex-col items-center py-12">

                        <AlertCircle className="size-10 text-destructive" />

                        <h3 className="mt-4 font-semibold">

                            Unable to load DNS records

                        </h3>

                        <Button
                            className="mt-4"
                            variant="outline"
                            onClick={() => activeQuery.refetch()}
                        >

                            Retry

                        </Button>

                    </CardContent>

                </Card>

            ) : filteredRecords.length === 0 ? (

                <Card>

                    <CardContent className="flex flex-col items-center py-12">

                        <Server className="size-12 text-muted-foreground" />

                        <h3 className="mt-4 font-semibold">

                            {records.length
                                ? "No matching records"
                                : "No DNS records available"
                            }

                        </h3>

                        <p className="mt-2 text-sm text-muted-foreground">

                            {records.length
                                ? "Try changing your search filters."
                                : "Synchronize a zone or create a DNS record."
                            }

                        </p>

                        {selectedZone && !records.length && (

                            <Button
                                className="mt-4"
                                onClick={() => setCreateOpen(true)}
                            >

                                <Plus className="size-4" />

                                Add DNS Record

                            </Button>

                        )}

                    </CardContent>

                </Card>

            ) : (

                <DnsRecordsTable
                    records={filteredRecords}
                    selected={selected}
                    onSelectionChange={setSelected}
                    zoneNames={zoneNames}
                />

            )}

            {/* MODALS */}

            {selectedZone && (

                <>

                    <CreateDnsRecordModal
                        accountId={selectedZone.accountId}
                        zoneId={selectedZone.zoneId}
                        zoneName={selectedZone.name}
                        open={createOpen}
                        onOpenChange={setCreateOpen}
                    />

                    <CreateTunnelDnsModal
                        accountId={selectedZone.accountId}
                        zoneId={selectedZone.zoneId}
                        zoneName={selectedZone.name}
                        open={tunnelOpen}
                        onOpenChange={setTunnelOpen}
                    />

                </>

            )}

            <BulkDeleteDnsRecordsModal
                records={selectedRecords}
                open={bulkDeleteOpen}
                onOpenChange={setBulkDeleteOpen}
                onDeleted={(keys) => {

                    setSelected((previous) => {

                        const next = new Set(previous);

                        keys.forEach(
                            (key) => next.delete(key)
                        );

                        return next;

                    });

                }}
            />

        </div>

    );
}