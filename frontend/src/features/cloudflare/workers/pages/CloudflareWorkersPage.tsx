import { useMemo, useState } from "react";

import {
    useNavigate,
    useSearchParams,
} from "react-router-dom";

import {
    Code2,
    Plus,
    RefreshCw,
    Search,
    AlertCircle,
} from "lucide-react";

import { toast } from "sonner";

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

import AppPageHeader from "@/components/common/AppPageHeader";

import {
    useGetCloudflareAccountsQuery,
} from "../../accounts/api/cloudflareAccountApi";

import {
    useGetCloudflareWorkersQuery,
    useGetCloudflareWorkersByAccountQuery,
    useSyncCloudflareWorkersMutation,
} from "../api/cloudflareWorkerApi";

import { WorkerCard } from "../components/WorkerCard";
import { WorkerStats } from "../components/WorkerStats";
import { CreateWorkerModal } from "../components/CreateWorkerModal";
import { SyncWorkersButton } from "../components/SyncWorkersButton";

import { getWorkerRoute } from "../utils/worker.utils";

const GRID_CLASSES = {
    "2": "grid-cols-1 md:grid-cols-2",
    "3": "grid-cols-1 md:grid-cols-2 xl:grid-cols-3",
    "4": "grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4",
};

type GridSize = keyof typeof GRID_CLASSES;

export default function CloudflareWorkersPage() {

    const navigate = useNavigate();

    const [params, setParams] = useSearchParams();

    const accountId = params.get("accountId") ?? "all";

    const [search, setSearch] = useState("");

    const [gridSize, setGridSize] =
        useState<GridSize>("3");

    const [createOpen, setCreateOpen] = useState(false);

    const [syncingAll, setSyncingAll] = useState(false);

    const accountsQuery = useGetCloudflareAccountsQuery();

    const accounts = accountsQuery.data ?? [];

    const allWorkers = useGetCloudflareWorkersQuery(
        undefined,
        {
            skip: accountId !== "all",
        }
    );

    const accountWorkers =
        useGetCloudflareWorkersByAccountQuery(
            accountId,
            {
                skip: accountId === "all",
            }
        );

    const query = accountId === "all"
        ? allWorkers
        : accountWorkers;

    const workers = query.currentData ?? [];

    const [syncWorkers] =
        useSyncCloudflareWorkersMutation();

    const accountNames = useMemo(
        () => new Map(
            accounts.map((account) => [
                account.accountId,
                account.name,
            ])
        ),
        [accounts]
    );

    const filteredWorkers = useMemo(() => {

        const keyword = search.trim().toLowerCase();

        if (!keyword) return workers;

        return workers.filter((worker) =>
            [
                worker.name,
                worker.workerId,
                accountNames.get(worker.accountId),
                ...(worker.tags ?? []),
            ].some((value) =>
                value?.toLowerCase().includes(keyword)
            )
        );

    }, [workers, search, accountNames]);

    const changeAccount = (value: string) => {

        setParams((previous) => {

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

        if (syncingAll || !accounts.length) return;

        setSyncingAll(true);

        let successful = 0;
        let failed = 0;

        try {
            for (const account of accounts) {

                try {
                    await syncWorkers({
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
                    `${successful} accounts synchronized, ${failed} failed`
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
                title="Cloudflare Workers"
                subtitle="Manage serverless applications across Cloudflare accounts"
                actions={
                    <div className="flex flex-wrap gap-2">

                        <Button
                            variant="outline"
                            disabled={query.isFetching}
                            onClick={() => query.refetch()}
                        >
                            <RefreshCw
                                className={`size-4 ${
                                    query.isFetching ? "animate-spin" : ""
                                }`}
                            />

                            Refresh
                        </Button>

                        {accountId === "all" ? (

                            <Button
                                variant="outline"
                                disabled={syncingAll || !accounts.length}
                                onClick={handleSyncAll}
                            >
                                <RefreshCw
                                    className={`size-4 ${
                                        syncingAll ? "animate-spin" : ""
                                    }`}
                                />

                                {syncingAll ? "Syncing..." : "Sync All"}
                            </Button>

                        ) : (

                            <SyncWorkersButton
                                accountId={accountId}
                                disabled={syncingAll}
                            />

                        )}

                        <Button
                            disabled={!accounts.length}
                            onClick={() => setCreateOpen(true)}
                        >
                            <Plus className="size-4" />
                            Create Worker
                        </Button>

                    </div>
                }
            />

            <WorkerStats workers={workers} />

            {accountsQuery.isError && (
                <p className="rounded-lg border p-3 text-sm text-destructive">
                    Unable to load Cloudflare accounts.
                </p>
            )}

            <div className="flex flex-wrap items-center gap-3">

                <Select
                    value={accountId}
                    onValueChange={changeAccount}
                >
                    <SelectTrigger className="w-full sm:w-64">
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

                <div className="relative min-w-48 flex-1">

                    <Search className="absolute left-3 top-1/2 size-4
                                       -translate-y-1/2 text-muted-foreground" />

                    <Input
                        placeholder="Search Workers..."
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                        className="pl-9"
                    />

                </div>

                <Select
                    value={gridSize}
                    onValueChange={(value) =>
                        setGridSize(value as GridSize)
                    }
                >
                    <SelectTrigger className="w-32">
                        <SelectValue />
                    </SelectTrigger>

                    <SelectContent>
                        <SelectItem value="2">2 Columns</SelectItem>
                        <SelectItem value="3">3 Columns</SelectItem>
                        <SelectItem value="4">4 Columns</SelectItem>
                    </SelectContent>
                </Select>

                <span className="text-sm text-muted-foreground">
                    {filteredWorkers.length} of {workers.length}
                </span>

            </div>

            {query.isFetching && !query.currentData ? (

                <div className={`grid gap-4 ${GRID_CLASSES[gridSize]}`}>

                    {Array.from({ length: 6 }, (_, index) => (
                        <Skeleton
                            key={index}
                            className="h-72 rounded-xl"
                        />
                    ))}

                </div>

            ) : query.isError ? (

                <Card>
                    <CardContent className="flex flex-col items-center py-12">

                        <AlertCircle className="size-10 text-destructive" />

                        <p className="mt-3 font-medium">
                            Unable to load Workers
                        </p>

                        <Button
                            className="mt-4"
                            variant="outline"
                            onClick={() => query.refetch()}
                        >
                            Retry
                        </Button>

                    </CardContent>
                </Card>

            ) : filteredWorkers.length === 0 ? (

                <Card>
                    <CardContent className="flex flex-col items-center py-16">

                        <div className="rounded-full bg-orange-500/10 p-5">
                            <Code2 className="size-10 text-orange-500" />
                        </div>

                        <h3 className="mt-4 text-lg font-semibold">
                            {workers.length
                                ? "No matching Workers"
                                : "No Workers found"
                            }
                        </h3>

                        <p className="mt-1 text-sm text-muted-foreground">
                            {workers.length
                                ? "Try a different search keyword."
                                : "Create a Worker or synchronize existing Workers."
                            }
                        </p>

                        <Button
                            className="mt-5"
                            disabled={!workers.length && !accounts.length}
                            onClick={() => {
                                if (workers.length) {
                                    setSearch("");
                                } else {
                                    setCreateOpen(true);
                                }
                            }}
                        >
                            {workers.length
                                ? "Clear Search"
                                : "Create Worker"
                            }
                        </Button>

                    </CardContent>
                </Card>

            ) : (

                <div className={`grid gap-4 ${GRID_CLASSES[gridSize]}`}>

                    {filteredWorkers.map((worker) => (

                        <WorkerCard
                            key={`${worker.accountId}:${worker.workerId}`}
                            worker={worker}
                            accountName={
                                accountNames.get(worker.accountId)
                            }
                        />

                    ))}

                </div>

            )}

            <CreateWorkerModal
                open={createOpen}
                onOpenChange={setCreateOpen}
                accountId={
                    accountId === "all"
                        ? undefined
                        : accountId
                }
                onCreated={(worker) =>
                    navigate(getWorkerRoute(worker))
                }
            />

        </div>
    );
}