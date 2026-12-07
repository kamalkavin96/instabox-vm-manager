import { useMemo, useState } from "react";

import { useSearchParams } from "react-router-dom";

import {
    HardDrive,
    DatabaseBackup,
    Layers,
    RefreshCw,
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
    useGetOracleStorageQuery,
} from "../api/oracleStorageApi";

import {
    useGetOracleTenanciesQuery,
} from "../../tenancies";

import StorageCard from "../components/StorageCard";

import SyncStorageButton from "../components/SyncStorageButton";

const STORAGE_TYPES = [

    "BLOCK_VOLUME",

    "BOOT_VOLUME",

    "BLOCK_VOLUME_BACKUP",

    "BOOT_VOLUME_BACKUP",

    "VOLUME_GROUP",

    "VOLUME_GROUP_BACKUP",

] as const;

export default function OracleStoragePage() {

    const [params, setParams] = useSearchParams();

    const tenancyId = params.get("tenancyId") ?? "all";

    const compartmentId = params.get("compartmentId") ?? "all";

    const type = params.get("type") ?? "all";

    const [search, setSearch] = useState("");

    const [region, setRegion] = useState("all");

    const [status, setStatus] = useState("all");

    const {
        data: resources = [],
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetOracleStorageQuery();

    const { data: tenancies = [] } =
        useGetOracleTenanciesQuery();

    const regions = [...new Set(
        resources.map(resource => resource.region),
    )].sort();

    const statuses = [...new Set(
        resources.map(resource => resource.lifecycleState)
            .filter((value): value is string => !!value),
    )];

    const filtered = useMemo(() => {

        const keyword = search.toLowerCase().trim();

        return resources.filter(resource => {

            if (tenancyId !== "all" &&
                resource.tenancyId !== tenancyId)
                return false;

            if (compartmentId !== "all" &&
                resource.compartmentId !== compartmentId)
                return false;

            if (type !== "all" &&
                resource.resourceType !== type)
                return false;

            if (region !== "all" &&
                resource.region !== region)
                return false;

            if (status !== "all" &&
                resource.lifecycleState !== status)
                return false;

            return [

                resource.displayName,

                resource.resourceId,

                resource.region,

            ].some(value =>
                value?.toLowerCase().includes(keyword),
            );
        });

    }, [
        resources,
        tenancyId,
        compartmentId,
        type,
        region,
        status,
        search,
    ]);

    const volumes = resources.filter(resource =>

        ["BLOCK_VOLUME", "BOOT_VOLUME"].includes(
            resource.resourceType,
        ) && resource.lifecycleState !== "TERMINATED",
    );

    const capacity = volumes.reduce(

        (total, resource) =>
            total + (resource.sizeInGBs ?? 0),

        0,
    );

    const backups = resources.filter(resource =>

        resource.resourceType.includes("BACKUP") &&
        resource.lifecycleState !== "TERMINATED",
    );

    function updateParam(key: string, value: string) {

        setParams(previous => {

            const next = new URLSearchParams(previous);

            if (value === "all") {

                next.delete(key);

            } else {

                next.set(key, value);
            }

            if (key === "tenancyId") {

                next.delete("compartmentId");
            }

            return next;
        });
    }

    return (

        <div className="space-y-6">

            <AppPageHeader

                title="Block Storage"

                subtitle="Manage Oracle volumes, backups and storage resources"

                actions={

                    <div className="flex flex-wrap gap-2">

                        <SyncStorageButton />

                        {tenancyId !== "all" && (

                            <SyncStorageButton
                                tenancyId={tenancyId}
                            />

                        )}

                        <Button

                            variant="outline"

                            disabled={isFetching}

                            onClick={() => void refetch()}

                        >

                            <RefreshCw className="size-4" />

                            Refresh

                        </Button>

                    </div>
                }

            />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                {[
                    {
                        label: "Total Resources",
                        value: resources.length,
                        icon: Layers,
                    },
                    {
                        label: "Volumes",
                        value: volumes.length,
                        icon: HardDrive,
                    },
                    {
                        label: "Total Capacity",
                        value: `${capacity} GB`,
                        icon: HardDrive,
                    },
                    {
                        label: "Backups",
                        value: backups.length,
                        icon: DatabaseBackup,
                    },
                ].map(stat => (

                    <Card key={stat.label}>

                        <CardContent className="flex items-center gap-4 p-5">

                            <div className="rounded-xl bg-primary/10 p-3">

                                <stat.icon className="size-6 text-primary" />

                            </div>

                            <div>

                                <p className="text-sm text-muted-foreground">

                                    {stat.label}

                                </p>

                                <p className="text-2xl font-semibold">

                                    {stat.value}

                                </p>

                            </div>

                        </CardContent>

                    </Card>

                ))}

            </div>

            <div className="flex flex-wrap gap-2">

                <Button

                    variant={type === "all" ? "default" : "outline"}

                    onClick={() => updateParam("type", "all")}

                >

                    All Resources

                </Button>

                {STORAGE_TYPES.map(item => (

                    <Button

                        key={item}

                        variant={type === item ? "default" : "outline"}

                        onClick={() => updateParam("type", item)}

                    >

                        {item.replaceAll("_", " ")}

                    </Button>

                ))}

            </div>

            <Card>

                <CardContent className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-4">

                    <div className="relative">

                        <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />

                        <Input

                            className="pl-9"

                            placeholder="Search storage..."

                            value={search}

                            onChange={event =>
                                setSearch(event.target.value)
                            }

                        />

                    </div>

                    <Select

                        value={tenancyId}

                        onValueChange={value =>
                            updateParam("tenancyId", value)
                        }

                    >

                        <SelectTrigger>
                            <SelectValue />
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
                            <SelectValue />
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
                            <SelectValue />
                        </SelectTrigger>

                        <SelectContent>

                            <SelectItem value="all">
                                All Statuses
                            </SelectItem>

                            {statuses.map(item => (

                                <SelectItem
                                    key={item}
                                    value={item}
                                >

                                    {item}

                                </SelectItem>

                            ))}

                        </SelectContent>

                    </Select>

                </CardContent>

            </Card>

            <p className="text-sm text-muted-foreground">

                Showing {filtered.length} of {resources.length} resources

            </p>

            {isLoading ? (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {Array.from({ length: 6 }).map((_, index) => (

                        <Skeleton
                            key={index}
                            className="h-72"
                        />

                    ))}

                </div>

            ) : isError ? (

                <Card>

                    <CardContent className="p-10 text-center">

                        Unable to load storage resources.

                        <Button

                            className="ml-3"

                            onClick={() => void refetch()}

                        >

                            Retry

                        </Button>

                    </CardContent>

                </Card>

            ) : filtered.length === 0 ? (

                <div className="rounded-lg border border-dashed p-12 text-center">

                    <HardDrive className="mx-auto size-12 text-muted-foreground" />

                    <h3 className="my-4 font-semibold">

                        No Storage Resources Found

                    </h3>

                    <SyncStorageButton />

                </div>

            ) : (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {filtered.map(resource => (

                        <StorageCard

                            key={`${resource.tenancyId}:${resource.resourceId}`}

                            resource={resource}

                            tenancyName={

                                tenancies.find(tenancy =>
                                    tenancy.tenancyId === resource.tenancyId,
                                )?.accountName

                            }

                        />

                    ))}

                </div>

            )}

        </div>
    );
}