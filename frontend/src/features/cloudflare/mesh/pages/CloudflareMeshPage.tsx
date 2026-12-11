import { useState } from "react";

import { useSearchParams } from "react-router-dom";

import {

    Network,

    Plus,

    RefreshCw,

    Search,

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

    useGetCloudflareMeshNodesQuery,

    useGetCloudflareMeshNodesByAccountQuery,

    useSyncCloudflareMeshNodesMutation,

} from "../api/cloudflareMeshApi";

import { MeshNodeCard } from "../components/MeshNodeCard";
import { MeshNodeFormModal } from "../components/MeshNodeFormModal";
import { SyncMeshNodesButton } from "../components/SyncMeshNodesButton";

export default function CloudflareMeshPage() {

    const [searchParams, setSearchParams] =
        useSearchParams();

    const accountId =
        searchParams.get("accountId") ?? "all";

    const [search, setSearch] = useState("");

    const [status, setStatus] = useState("all");

    const [createOpen, setCreateOpen] =
        useState(false);

    const [syncingAll, setSyncingAll] =
        useState(false);

    const accountsQuery =
        useGetCloudflareAccountsQuery();

    const accounts = accountsQuery.currentData ?? [];

    const allQuery = useGetCloudflareMeshNodesQuery(
        undefined,
        {
            skip: accountId !== "all",
        }
    );

    const accountQuery =
        useGetCloudflareMeshNodesByAccountQuery(
            accountId,
            {
                skip: accountId === "all",
            }
        );

    const activeQuery =
        accountId === "all"
            ? allQuery
            : accountQuery;

    const nodes = activeQuery.currentData ?? [];

    const [syncNodes] =
        useSyncCloudflareMeshNodesMutation();

    const filteredNodes = nodes.filter(node => {

        const keyword = search.toLowerCase().trim();

        const matchesSearch =

            node.name.toLowerCase().includes(keyword)

            || node.nodeId.toLowerCase().includes(keyword);

        const matchesStatus =

            status === "all"

            || node.status === status;

        return matchesSearch && matchesStatus;

    });

    const stats = [

        {
            title: "Total Nodes",
            value: nodes.length,
            color: "text-blue-500",
        },

        {
            title: "Online",
            value: nodes.filter(
                node => node.status === "healthy"
            ).length,
            color: "text-green-500",
        },

        {
            title: "Offline",
            value: nodes.filter(
                node => node.status === "down"
            ).length,
            color: "text-red-500",
        },

        {
            title: "Inactive",
            value: nodes.filter(
                node => node.status === "inactive"
            ).length,
            color: "text-muted-foreground",
        },

        {
            title: "Degraded",
            value: nodes.filter(
                node => node.status === "degraded"
            ).length,
            color: "text-amber-500",
        },

    ];

    const handleSyncAll = async () => {

        setSyncingAll(true);

        let successful = 0;

        let failed = 0;

        try {

            for (const account of accounts) {

                try {

                    await syncNodes({

                        accountId: account.accountId,

                        removeMissing: false,

                    }).unwrap();

                    successful++;

                } catch {

                    failed++;
                }
            }

            if (failed) {

                toast.warning(
                    `${successful} accounts synced, ${failed} failed`
                );

            } else {

                toast.success(
                    `${successful} accounts synchronized`
                );
            }

        } finally {

            setSyncingAll(false);
        }
    };

    return (

        <div className="space-y-6">

            <AppPageHeader
                title="Cloudflare Mesh"
                subtitle="Manage private network nodes and connectivity"
                actions={

                    <div className="flex flex-wrap gap-2">

                        <Button
                            variant="outline"
                            disabled={activeQuery.isFetching}
                            onClick={() => activeQuery.refetch()}
                        >

                            <RefreshCw className="size-4" />

                            Refresh

                        </Button>

                        {accountId !== "all" ? (

                            <SyncMeshNodesButton
                                accountId={accountId}
                                className=""
                            />

                        ) : (

                            <Button
                                variant="outline"
                                disabled={
                                    syncingAll
                                    || accounts.length === 0
                                }
                                onClick={handleSyncAll}
                            >

                                {syncingAll
                                    ? <Loader2 className="size-4 animate-spin" />
                                    : <RefreshCw className="size-4" />
                                }

                                Sync All Accounts

                            </Button>

                        )}

                        <Button
                            disabled={
                                accountId === "all"
                                || !accounts.some(
                                    account =>
                                        account.accountId === accountId
                                )
                            }
                            onClick={() => setCreateOpen(true)}
                        >

                            <Plus className="size-4" />

                            Create Node

                        </Button>

                    </div>

                }
            />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">

                {stats.map(stat => (

                    <Card key={stat.title}>

                        <CardContent>

                            <p className="text-sm text-muted-foreground">

                                {stat.title}

                            </p>

                            <p className={`mt-2 text-2xl font-semibold ${stat.color}`}>

                                {stat.value}

                            </p>

                        </CardContent>

                    </Card>

                ))}

            </div>

            <div className="flex flex-wrap gap-3">

                <Select
                    value={accountId}
                    onValueChange={value => {

                        setCreateOpen(false);

                        setSearchParams(
                            value === "all"
                                ? {}
                                : { accountId: value }
                        );

                    }}
                >

                    <SelectTrigger className="w-[240px]">

                        <SelectValue />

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

                                {account.name}

                            </SelectItem>

                        ))}

                    </SelectContent>

                </Select>

                <div className="relative min-w-[200px] flex-1">

                    <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                        className="pl-9"
                        placeholder="Search Mesh nodes..."
                        value={search}
                        onChange={event =>
                            setSearch(event.target.value)
                        }
                    />

                </div>

                <Select
                    value={status}
                    onValueChange={setStatus}
                >

                    <SelectTrigger className="w-[160px]">

                        <SelectValue />

                    </SelectTrigger>

                    <SelectContent>

                        <SelectItem value="all">All Status</SelectItem>

                        <SelectItem value="healthy">Online</SelectItem>

                        <SelectItem value="down">Offline</SelectItem>

                        <SelectItem value="inactive">Inactive</SelectItem>

                        <SelectItem value="degraded">Degraded</SelectItem>

                    </SelectContent>

                </Select>

            </div>

            {accountsQuery.isError && (

                <p className="text-sm text-destructive">

                    Unable to load Cloudflare accounts.

                </p>

            )}

            {accountId === "all" && (

                <p className="text-xs text-muted-foreground">

                    Select a Cloudflare account to create a Mesh node.

                </p>

            )}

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

                    <CardContent className="space-y-4 py-8 text-center">

                        <p>Unable to load Mesh nodes.</p>

                        <Button
                            variant="outline"
                            onClick={() => activeQuery.refetch()}
                        >

                            Retry

                        </Button>

                    </CardContent>

                </Card>

            ) : filteredNodes.length === 0 ? (

                <Card>

                    <CardContent className="flex flex-col items-center py-12">

                        <Network className="size-12 text-muted-foreground" />

                        <h3 className="mt-4 font-semibold">

                            No Mesh nodes found

                        </h3>

                        <p className="mt-2 text-sm text-muted-foreground">

                            Create a node, synchronize your account
                            or change the filters.

                        </p>

                    </CardContent>

                </Card>

            ) : (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">

                    {filteredNodes.map(node => (

                        <MeshNodeCard
                            key={`${node.accountId}:${node.nodeId}`}
                            node={node}
                            accountName={

                                accounts.find(
                                    account =>
                                        account.accountId === node.accountId
                                )?.name

                            }
                        />

                    ))}

                </div>

            )}

            {accountId !== "all" && (

                <MeshNodeFormModal
                    accountId={accountId}
                    open={createOpen}
                    onOpenChange={setCreateOpen}
                />

            )}

        </div>

    );
}