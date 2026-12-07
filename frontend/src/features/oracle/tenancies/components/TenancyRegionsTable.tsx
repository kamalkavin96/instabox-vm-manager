import { useState } from "react";

import {
    Globe2,
    RefreshCw,
    Search,
    Star,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import {
    useGetOracleSubscribedRegionsQuery,
    useGetOracleAvailableRegionsQuery,
} from "../api/oracleTenancyApi";

import {
    getErrorMessage,
    getRegionLabel,
} from "../utils/tenancy.utils";

interface TenancyRegionsTableProps {
    tenancyId: string;
    defaultRegion: string;
}

export default function TenancyRegionsTable({
    tenancyId,
    defaultRegion,
}: TenancyRegionsTableProps) {

    const [showAvailable, setShowAvailable] = useState(false);

    const [search, setSearch] = useState("");

    const subscribedQuery =
        useGetOracleSubscribedRegionsQuery(tenancyId, {
            skip: !tenancyId,
        });

    const availableQuery =
        useGetOracleAvailableRegionsQuery(tenancyId, {
            skip: !tenancyId || !showAvailable,
        });

    const subscribed = subscribedQuery.currentData ?? [];

    const available = availableQuery.currentData ?? [];

    const subscribedMap = new Map(
        subscribed.map((region) => [
            region.regionName,
            region,
        ]),
    );

    const rows = showAvailable
        ? available.map((region) => ({
            ...region,
            status:
                subscribedMap.get(region.regionName)?.status ??
                "NOT_SUBSCRIBED",
            homeRegion:
                subscribedMap.get(region.regionName)?.homeRegion ??
                false,
        }))
        : subscribed;

    const filtered = rows.filter((region) => {

        const term = search.toLowerCase();

        return [
            region.regionName,
            region.regionKey,
            getRegionLabel(region.regionName),
        ].some((value) =>
            value.toLowerCase().includes(term),
        );
    });

    const loading =
        subscribedQuery.isLoading ||
        (showAvailable && availableQuery.isLoading);

    const fetching =
        subscribedQuery.isFetching ||
        (showAvailable && availableQuery.isFetching);

    const error =
        subscribedQuery.error ||
        (showAvailable ? availableQuery.error : undefined);

    function refresh() {

        void subscribedQuery.refetch();

        if (showAvailable) {
            void availableQuery.refetch();
        }
    }

    return (
        <div className="space-y-4">

            <div className="flex flex-wrap items-center justify-between gap-3">

                <div className="flex gap-2">

                    <Button
                        size="sm"
                        variant={!showAvailable ? "default" : "outline"}
                        onClick={() => setShowAvailable(false)}
                    >
                        Subscribed
                    </Button>

                    <Button
                        size="sm"
                        variant={showAvailable ? "default" : "outline"}
                        onClick={() => setShowAvailable(true)}
                    >
                        All Available
                    </Button>

                </div>

                <Button
                    size="sm"
                    variant="outline"
                    disabled={fetching}
                    onClick={refresh}
                >
                    <RefreshCw
                        className={`size-4 ${
                            fetching ? "animate-spin" : ""
                        }`}
                    />

                    Refresh
                </Button>

            </div>

            <div className="relative max-w-sm">

                <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />

                <Input
                    className="pl-9"
                    placeholder="Search regions..."
                    value={search}
                    onChange={(event) =>
                        setSearch(event.target.value)
                    }
                />

            </div>

            {loading ? (

                <Skeleton className="h-48 w-full" />

            ) : error ? (

                <div className="rounded-lg border border-destructive/30 p-5 text-sm text-destructive">
                    {getErrorMessage(error, "Unable to load regions")}
                </div>

            ) : (

                <div className="overflow-x-auto rounded-lg border">

                    <Table>

                        <TableHeader>
                            <TableRow>
                                <TableHead>Region</TableHead>
                                <TableHead>Region ID</TableHead>
                                <TableHead>Key</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Type</TableHead>
                            </TableRow>
                        </TableHeader>

                        <TableBody>

                            {filtered.map((region) => (

                                <TableRow key={region.regionName}>

                                    <TableCell>

                                        <div className="flex items-center gap-2">

                                            <Globe2 className="size-4 text-muted-foreground" />

                                            {getRegionLabel(region.regionName)}

                                        </div>

                                    </TableCell>

                                    <TableCell className="font-mono text-xs">
                                        {region.regionName}
                                    </TableCell>

                                    <TableCell>
                                        {region.regionKey}
                                    </TableCell>

                                    <TableCell>

                                        <Badge
                                            variant="outline"
                                            className={
                                                region.status?.toUpperCase() === "READY"
                                                    ? "border-emerald-500/30 text-emerald-600"
                                                    : ""
                                            }
                                        >
                                            {region.status ?? "Unknown"}
                                        </Badge>

                                    </TableCell>

                                    <TableCell>

                                        <div className="flex flex-wrap gap-1">

                                            {region.homeRegion && (

                                                <Badge
                                                    variant="secondary"
                                                    className="gap-1"
                                                >
                                                    <Star className="size-3" />
                                                    Home
                                                </Badge>

                                            )}

                                            {region.regionName === defaultRegion && (
                                                <Badge variant="outline">
                                                    Default
                                                </Badge>
                                            )}

                                        </div>

                                    </TableCell>

                                </TableRow>

                            ))}

                            {filtered.length === 0 && (

                                <TableRow>

                                    <TableCell
                                        colSpan={5}
                                        className="py-10 text-center text-muted-foreground"
                                    >
                                        No regions found
                                    </TableCell>

                                </TableRow>

                            )}

                        </TableBody>

                    </Table>

                </div>

            )}

        </div>
    );
}