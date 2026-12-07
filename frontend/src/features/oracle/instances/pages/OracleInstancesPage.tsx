import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import {
    Server,
    Cpu,
    MemoryStick,
    Plus,
    RefreshCw,
    Search,
} from "lucide-react";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    useGetOracleTenanciesQuery,
} from "../../tenancies/api/oracleTenancyApi";

import {
    useGetOracleCompartmentsByTenancyQuery,
} from "../../compartments";

import {
    useGetOracleInstancesQuery,
} from "../api/oracleInstanceApi";

import {
    getErrorMessage,
} from "../../tenancies/utils/tenancy.utils";

import InstanceCard from "../components/InstanceCard";
import InstanceFormModal from "../components/InstanceFormModal";
import SyncInstancesButton from "../components/SyncInstancesButton";

export default function OracleInstancesPage() {

    const [params, setParams] = useSearchParams();

    const tenancyId = params.get("tenancyId") ?? "";

    const compartmentId = params.get("compartmentId") ?? "";

    const [regionOverride, setRegionOverride] = useState("");

    const [search, setSearch] = useState("");

    const [status, setStatus] = useState("all");

    const [createOpen, setCreateOpen] = useState(false);

    const { data: tenancies = [] } =
        useGetOracleTenanciesQuery();

    const selectedTenancy = tenancies.find(
        (item) => item.tenancyId === tenancyId,
    );

    const region =
        regionOverride || selectedTenancy?.region || "";

    const compartmentsQuery =
        useGetOracleCompartmentsByTenancyQuery(
            tenancyId,
            { skip: !tenancyId },
        );

    const {
        data: instances = [],
        isLoading,
        isFetching,
        error,
        refetch,
    } = useGetOracleInstancesQuery();

    const compartments =
        compartmentsQuery.currentData ?? [];

    const validCompartment =
        compartmentId === tenancyId ||
        compartments.some(
            (item) =>
                item.compartmentId === compartmentId &&
                item.lifecycleState === "ACTIVE",
        );

    const validScope = Boolean(
        selectedTenancy &&
        compartmentId &&
        region &&
        validCompartment,
    );

    const scoped = instances.filter((item) =>

        (!tenancyId || item.tenancyId === tenancyId) &&

        (!compartmentId ||
            item.compartmentId === compartmentId) &&

        (!regionOverride ||
            item.region === regionOverride),
    );

    const filtered = scoped.filter((item) => {

        const term = search.trim().toLowerCase();

        return (
            status === "all" ||
            item.lifecycleState === status
        ) && [
            item.displayName,
            item.shape,
            item.publicIp,
            item.privateIp,
            item.instanceId,
        ].some((value) =>
            value?.toLowerCase().includes(term),
        );
    });

    const activeInstances = scoped.filter(
        (item) => item.lifecycleState !== "TERMINATED",
    );

    const running = activeInstances.filter(
        (item) => item.lifecycleState === "RUNNING",
    );

    const stats = [
        {
            label: "Instances",
            value: activeInstances.length,
            icon: Server,
        },
        {
            label: "Running",
            value: running.length,
            icon: Server,
        },
        {
            label: "Allocated OCPUs",
            value: activeInstances.reduce(
                (sum, item) => sum + (item.ocpus ?? 0),
                0,
            ),
            icon: Cpu,
        },
        {
            label: "Allocated Memory",
            value: `${activeInstances.reduce(
                (sum, item) => sum + (item.memoryInGBs ?? 0),
                0,
            )} GB`,
            icon: MemoryStick,
        },
    ];

    function selectTenancy(value: string) {

        setParams((previous) => {

            const next = new URLSearchParams(previous);

            if (value === "all") {

                next.delete("tenancyId");

            } else {

                next.set("tenancyId", value);
            }

            next.delete("compartmentId");

            return next;
        });

        setRegionOverride("");
        setCreateOpen(false);
    }

    return (
        <div className="space-y-6">

            <AppPageHeader
                title="Oracle Compute Instances"
                subtitle="Manage Oracle Cloud virtual machines"
                actions={
                    <div className="flex flex-wrap gap-2">

                        <Button
                            variant="outline"
                            disabled={isFetching}
                            onClick={() => void refetch()}
                        >
                            <RefreshCw
                                className={`size-4 ${isFetching ? "animate-spin" : ""
                                    }`}
                            />
                            Refresh
                        </Button>

                        {/* <SyncInstancesButton
                            tenancyId={validScope ? tenancyId : ""}
                            compartmentId={compartmentId}
                            region={region}
                        /> */}

                        <SyncInstancesButton
                            // tenancyId={tenancyId}
                            label="Sync All"
                        />

                        <Button
                            disabled={!validScope}
                            onClick={() => setCreateOpen(true)}
                        >
                            <Plus className="size-4" />
                            Create Instance
                        </Button>

                    </div>
                }
            />

            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">

                {stats.map((stat) => (

                    <Card key={stat.label}>

                        <CardContent className="flex items-center gap-3 p-5">

                            <div className="rounded-xl bg-primary/10 p-3">
                                <stat.icon className="size-5 text-primary" />
                            </div>

                            <div>

                                <p className="text-xs text-muted-foreground">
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

            <div className="flex flex-wrap items-center gap-3">

                <Select
                    value={tenancyId || "all"}
                    onValueChange={selectTenancy}
                >

                    <SelectTrigger className="w-52">
                        <SelectValue />
                    </SelectTrigger>

                    <SelectContent>

                        <SelectItem value="all">
                            All Tenancies
                        </SelectItem>

                        {tenancies.map((item) => (

                            <SelectItem
                                key={item.tenancyId}
                                value={item.tenancyId}
                            >
                                {item.accountName}
                            </SelectItem>

                        ))}

                    </SelectContent>

                </Select>

                <Select
                    value={compartmentId || "all"}
                    disabled={!tenancyId}
                    onValueChange={(value) => {

                        setParams((previous) => {

                            const next =
                                new URLSearchParams(previous);

                            if (value === "all") {

                                next.delete("compartmentId");

                            } else {

                                next.set("compartmentId", value);
                            }

                            return next;
                        });
                    }}
                >

                    <SelectTrigger className="w-52">
                        <SelectValue />
                    </SelectTrigger>

                    <SelectContent>

                        <SelectItem value="all">
                            All Compartments
                        </SelectItem>

                        {tenancyId && (

                            <SelectItem value={tenancyId}>
                                Root Compartment
                            </SelectItem>

                        )}

                        {compartments
                            .filter((item) =>
                                !item.rootCompartment &&
                                item.lifecycleState === "ACTIVE",
                            )
                            .map((item) => (

                                <SelectItem
                                    key={item.compartmentId}
                                    value={item.compartmentId}
                                >
                                    {item.name}
                                </SelectItem>

                            ))}

                    </SelectContent>

                </Select>

                <Input
                    className="w-44"
                    placeholder="OCI Region"
                    disabled={!tenancyId}
                    value={region}
                    onChange={(e) =>
                        setRegionOverride(e.target.value)
                    }
                />

                <Select
                    value={status}
                    onValueChange={setStatus}
                >

                    <SelectTrigger className="w-40">
                        <SelectValue />
                    </SelectTrigger>

                    <SelectContent>

                        <SelectItem value="all">
                            All Statuses
                        </SelectItem>

                        {[
                            "RUNNING",
                            "STOPPED",
                            "STARTING",
                            "STOPPING",
                            "PROVISIONING",
                            "TERMINATING",
                            "TERMINATED",
                        ].map((item) => (

                            <SelectItem
                                key={item}
                                value={item}
                            >
                                {item}
                            </SelectItem>

                        ))}

                    </SelectContent>

                </Select>

                <div className="relative min-w-48 flex-1">

                    <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />

                    <Input
                        className="pl-9"
                        placeholder="Search instances..."
                        value={search}
                        onChange={(e) =>
                            setSearch(e.target.value)
                        }
                    />

                </div>

            </div>

            {isLoading ? (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {Array.from({ length: 6 }).map((_, index) => (

                        <Skeleton
                            key={index}
                            className="h-72 rounded-xl"
                        />

                    ))}

                </div>

            ) : error ? (

                <div className="rounded-xl border p-10 text-center">

                    <p className="text-destructive">
                        {getErrorMessage(error, "Unable to load instances")}
                    </p>

                    <Button
                        className="mt-4"
                        onClick={() => void refetch()}
                    >
                        Retry
                    </Button>

                </div>

            ) : filtered.length === 0 ? (

                <div className="rounded-xl border border-dashed p-16 text-center">

                    <Server className="mx-auto mb-4 size-12 text-muted-foreground" />

                    <h3 className="font-semibold">
                        No instances found
                    </h3>

                    <p className="mt-2 text-sm text-muted-foreground">
                        Select a tenancy, compartment and region,
                        then synchronize your OCI instances.
                    </p>

                </div>

            ) : (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {filtered.map((instance) => (

                        <InstanceCard
                            key={`${instance.tenancyId}:${instance.instanceId}`}
                            instance={instance}
                        />

                    ))}

                </div>

            )}

            {validScope && (

                <InstanceFormModal
                    open={createOpen}
                    onOpenChange={setCreateOpen}
                    tenancyId={tenancyId}
                    compartmentId={compartmentId}
                    region={region}
                />

            )}

        </div>
    );
}