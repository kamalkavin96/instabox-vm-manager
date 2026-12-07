import { useMemo, useState } from "react";

import { useSearchParams } from "react-router-dom";

import {
    Database,
    RefreshCw,
    Zap,
    HardDrive,
    Search,
} from "lucide-react";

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
    useGetOracleHeatWaveSystemsQuery,
} from "../api/oracleHeatWaveApi";

import {
    useGetOracleTenanciesQuery,
} from "../../tenancies";

import HeatWaveCard from "../components/HeatWaveCard";

import SyncHeatWaveButton from "../components/SyncHeatWaveButton";

export default function OracleHeatWavePage() {

    const [searchParams, setSearchParams] =
        useSearchParams();

    const tenancyId =
        searchParams.get("tenancyId") ?? "all";

    const [search, setSearch] = useState("");

    const [region, setRegion] = useState("all");

    const [status, setStatus] = useState("all");

    const [clusterFilter, setClusterFilter] =
        useState("all");

    const {

        data: systems = [],

        isLoading,

        isFetching,

        isError,

        refetch,

    } = useGetOracleHeatWaveSystemsQuery();

    const { data: tenancies = [] } =
        useGetOracleTenanciesQuery();

    const tenancyNames = useMemo(

        () => new Map(

            tenancies.map(tenancy => [
                tenancy.tenancyId,
                tenancy.accountName,
            ]),

        ),

        [tenancies],
    );

    const regions = useMemo(

        () => [...new Set(
            systems.map(db => db.region),
        )].sort(),

        [systems],
    );

    const filteredSystems = useMemo(() => {

        const keyword = search.trim().toLowerCase();

        return systems.filter(db => {

            if (
                tenancyId !== "all" &&
                db.tenancyId !== tenancyId
            ) {
                return false;
            }

            if (
                region !== "all" &&
                db.region !== region
            ) {
                return false;
            }

            if (
                status !== "all" &&
                db.lifecycleState !== status
            ) {
                return false;
            }

            if (
                clusterFilter === "attached" &&
                !db.heatWaveClusterAttached
            ) {
                return false;
            }

            if (
                clusterFilter === "not-attached" &&
                db.heatWaveClusterAttached
            ) {
                return false;
            }

            return [

                db.displayName,

                db.dbSystemId,

                db.shapeName,

                db.mysqlVersion,

                db.ipAddress,

                db.region,

            ].some(value =>
                value?.toLowerCase().includes(keyword),
            );
        });

    }, [
        systems,
        search,
        tenancyId,
        region,
        status,
        clusterFilter,
    ]);

    const activeCount = systems.filter(
        db => db.lifecycleState === "ACTIVE",
    ).length;

    const clusterCount = systems.filter(
        db => db.heatWaveClusterAttached,
    ).length;

    const totalStorage = systems

        .filter(db => db.lifecycleState !== "DELETED")

        .reduce(
            (total, db) =>
                total + (db.dataStorageSizeInGBs ?? 0),
            0,
        );

    return (

        <div className="space-y-6">

            <AppPageHeader

                title="MySQL HeatWave"

                subtitle="Manage Oracle MySQL database systems and HeatWave clusters"

                actions={

                    <div className="flex flex-wrap gap-2">

                        <SyncHeatWaveButton
                            label="Sync All Tenancies"
                        />

                        {tenancyId !== "all" && (

                            <SyncHeatWaveButton

                                tenancyId={tenancyId}

                                label="Sync Selected Tenancy"

                            />

                        )}

                        <Button

                            variant="outline"

                            disabled={isFetching}

                            onClick={() => void refetch()}

                        >

                            <RefreshCw
                                className={`size-4 ${
                                    isFetching
                                        ? "animate-spin"
                                        : ""
                                }`}
                            />

                            Refresh

                        </Button>

                    </div>
                }

            />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <StatCard
                    label="Total DB Systems"
                    value={systems.length}
                    icon={Database}
                />

                <StatCard
                    label="Active Databases"
                    value={activeCount}
                    icon={Database}
                />

                <StatCard
                    label="HeatWave Clusters"
                    value={clusterCount}
                    icon={Zap}
                />

                <StatCard
                    label="Total Storage"
                    value={`${totalStorage} GB`}
                    icon={HardDrive}
                />

            </div>

            <Card>

                <CardContent className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-5">

                    <div className="relative">

                        <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />

                        <Input

                            className="pl-9"

                            placeholder="Search databases..."

                            value={search}

                            onChange={event =>
                                setSearch(event.target.value)
                            }

                        />

                    </div>

                    <Select

                        value={tenancyId}

                        onValueChange={value => {

                            setSearchParams(previous => {

                                const next =
                                    new URLSearchParams(previous);

                                if (value === "all") {

                                    next.delete("tenancyId");

                                } else {

                                    next.set("tenancyId", value);
                                }

                                return next;
                            });
                        }}

                    >

                        <SelectTrigger>

                            <SelectValue placeholder="Tenancy" />

                        </SelectTrigger>

                        <SelectContent>

                            <SelectItem value="all">

                                All Tenancies

                            </SelectItem>

                            {tenancies.map(tenancy => (

                                <SelectItem

                                    key={tenancy.tenancyId}

                                    value={tenancy.tenancyId}

                                >

                                    {tenancy.accountName}

                                </SelectItem>

                            ))}

                        </SelectContent>

                    </Select>

                    <Select
                        value={region}
                        onValueChange={setRegion}
                    >

                        <SelectTrigger>

                            <SelectValue placeholder="Region" />

                        </SelectTrigger>

                        <SelectContent>

                            <SelectItem value="all">

                                All Regions

                            </SelectItem>

                            {regions.map(item => (

                                <SelectItem
                                    key={item}
                                    value={item}
                                >

                                    {item}

                                </SelectItem>

                            ))}

                        </SelectContent>

                    </Select>

                    <Select
                        value={status}
                        onValueChange={setStatus}
                    >

                        <SelectTrigger>

                            <SelectValue placeholder="Status" />

                        </SelectTrigger>

                        <SelectContent>

                            <SelectItem value="all">
                                All Statuses
                            </SelectItem>

                            {[
                                "ACTIVE",
                                "INACTIVE",
                                "CREATING",
                                "UPDATING",
                                "DELETING",
                                "DELETED",
                                "FAILED",
                            ].map(item => (

                                <SelectItem
                                    key={item}
                                    value={item}
                                >

                                    {item}

                                </SelectItem>

                            ))}

                        </SelectContent>

                    </Select>

                    <Select

                        value={clusterFilter}

                        onValueChange={setClusterFilter}

                    >

                        <SelectTrigger>

                            <SelectValue placeholder="HeatWave Cluster" />

                        </SelectTrigger>

                        <SelectContent>

                            <SelectItem value="all">
                                All DB Systems
                            </SelectItem>

                            <SelectItem value="attached">
                                HeatWave Attached
                            </SelectItem>

                            <SelectItem value="not-attached">
                                MySQL Only
                            </SelectItem>

                        </SelectContent>

                    </Select>

                </CardContent>

            </Card>

            <p className="text-sm text-muted-foreground">

                Showing {filteredSystems.length} of {systems.length} DB systems

            </p>

            {isLoading ? (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {Array.from({ length: 6 }).map((_, index) => (

                        <Skeleton
                            key={index}
                            className="h-80"
                        />

                    ))}

                </div>

            ) : isError ? (

                <div className="rounded-lg border p-10 text-center">

                    <p className="text-destructive">

                        Unable to load DB systems

                    </p>

                    <Button

                        className="mt-4"

                        variant="outline"

                        onClick={() => void refetch()}

                    >

                        Retry

                    </Button>

                </div>

            ) : filteredSystems.length === 0 ? (

                <div className="rounded-lg border border-dashed p-12 text-center">

                    <Database className="mx-auto size-12 text-muted-foreground" />

                    <h3 className="mt-4 font-semibold">

                        No DB Systems Found

                    </h3>

                    <p className="mt-2 text-sm text-muted-foreground">

                        Synchronize your Oracle tenancies to discover MySQL databases.

                    </p>

                    <div className="mt-5">

                        <SyncHeatWaveButton />

                    </div>

                </div>

            ) : (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {filteredSystems.map(db => (

                        <HeatWaveCard

                            key={`${db.tenancyId}:${db.dbSystemId}`}

                            db={db}

                            tenancyName={
                                tenancyNames.get(db.tenancyId)
                            }

                        />

                    ))}

                </div>

            )}

        </div>
    );
}

function StatCard({

    label,
    value,
    icon: Icon,

}: {

    label: string;

    value: number | string;

    icon: typeof Database;

}) {

    return (

        <Card>

            <CardContent className="flex items-center gap-4 p-5">

                <div className="rounded-xl bg-primary/10 p-3">

                    <Icon className="size-6 text-primary" />

                </div>

                <div>

                    <p className="text-sm text-muted-foreground">

                        {label}

                    </p>

                    <p className="text-2xl font-semibold">

                        {value}

                    </p>

                </div>

            </CardContent>

        </Card>
    );
}