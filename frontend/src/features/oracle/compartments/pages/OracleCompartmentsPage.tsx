import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import {
    FolderTree,
    Folder,
    Plus,
    Search,
    LayoutGrid,
    RefreshCw,
    CheckCircle2,
    Building2,
} from "lucide-react";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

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
    useGetOracleCompartmentsQuery,
    useGetOracleCompartmentTreeQuery,
} from "../api/oracleCompartmentApi";

import type {
    OracleCompartment,
    OracleCompartmentTree,
} from "../types/compartment.types";

import {
    getCompartmentPath,
    getErrorMessage,
} from "../utils/compartment.utils";

import CompartmentCard from "../components/CompartmentCard";
import CompartmentTree from "../components/CompartmentTree";
import CompartmentFormModal from "../components/CompartmentFormModal";
import SyncCompartmentsButton from "../components/SyncCompartmentsButton";

export default function OracleCompartmentsPage() {

    const [searchParams, setSearchParams] = useSearchParams();

    const tenancyId =
        searchParams.get("tenancyId") ?? "all";

    const [search, setSearch] = useState("");

    const [status, setStatus] = useState("all");

    const [view, setView] =
        useState<"grid" | "tree">("grid");

    const [createOpen, setCreateOpen] = useState(false);

    const [parentId, setParentId] = useState("");

    const {
        data: tenancies = [],
    } = useGetOracleTenanciesQuery();

    const {
        data: compartments = [],
        isLoading,
        isFetching,
        error,
        refetch,
    } = useGetOracleCompartmentsQuery();

    const selectedTenancy = tenancies.find(
        (item) => item.tenancyId === tenancyId,
    );

    const treeQuery = useGetOracleCompartmentTreeQuery(
        tenancyId,
        {
            skip:
                tenancyId === "all" ||
                !selectedTenancy ||
                view !== "tree",
        },
    );

    const scoped = useMemo(
        () => compartments.filter(
            (item) =>
                tenancyId === "all" ||
                item.tenancyId === tenancyId,
        ),
        [compartments, tenancyId],
    );

    const filtered = scoped.filter((item) => {

        const term = search.trim().toLowerCase();

        const matchesSearch = [
            item.name,
            item.description,
            item.compartmentId,
        ].some((value) =>
            value?.toLowerCase().includes(term),
        );

        return matchesSearch && (
            status === "all" ||
            item.lifecycleState === status
        );
    });

    const matchingIds = new Set(
        filtered.map((item) => item.compartmentId),
    );

    function filterTree(
        nodes: OracleCompartmentTree[],
    ): OracleCompartmentTree[] {

        return nodes.flatMap((node) => {

            const children = filterTree(node.children);

            return matchingIds.has(
                node.compartment.compartmentId,
            ) || children.length > 0
                ? [{ ...node, children }]
                : [];
        });
    }

    function selectTenancy(value: string) {

        setSearchParams((previous) => {

            const next = new URLSearchParams(previous);

            if (value === "all") {
                next.delete("tenancyId");
            } else {
                next.set("tenancyId", value);
            }

            return next;
        });

        setParentId("");
    }

    function createChild(compartment: OracleCompartment) {

        setParentId(compartment.compartmentId);
        setCreateOpen(true);
    }

    const stats = [
        {
            label: "Total Compartments",
            value: scoped.filter(
                (item) => !item.rootCompartment,
            ).length,
            icon: Folder,
        },
        {
            label: "Active",
            value: scoped.filter(
                (item) =>
                    !item.rootCompartment &&
                    item.lifecycleState === "ACTIVE",
            ).length,
            icon: CheckCircle2,
        },
        {
            label: "Root Compartments",
            value: scoped.filter(
                (item) => item.rootCompartment,
            ).length,
            icon: Building2,
        },
        {
            label: "Nested Compartments",
            value: scoped.filter(
                (item) =>
                    !item.rootCompartment &&
                    item.parentCompartmentId !== item.tenancyId,
            ).length,
            icon: FolderTree,
        },
    ];

    return (
        <div className="space-y-6">

            <AppPageHeader
                title="Oracle Compartments"
                subtitle="Manage hierarchical Oracle Cloud resource groups"
                actions={
                    <div className="flex flex-wrap gap-2">

                        <Button
                            variant="outline"
                            disabled={isFetching}
                            onClick={() => void refetch()}
                        >
                            <RefreshCw
                                className={`size-4 ${
                                    isFetching ? "animate-spin" : ""
                                }`}
                            />

                            Refresh
                        </Button>

                        {selectedTenancy && (

                            <SyncCompartmentsButton
                                tenancyId={tenancyId}
                            />

                        )}

                        <Button
                            disabled={!selectedTenancy}
                            onClick={() => {
                                setParentId(tenancyId);
                                setCreateOpen(true);
                            }}
                        >
                            <Plus className="size-4" />
                            Create Compartment
                        </Button>

                    </div>
                }
            />

            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">

                {stats.map((stat) => (

                    <Card key={stat.label}>

                        <CardContent className="flex items-center gap-3 p-5">

                            <div className="rounded-lg bg-primary/10 p-3">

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
                    value={tenancyId}
                    onValueChange={selectTenancy}
                >

                    <SelectTrigger className="w-56">
                        <SelectValue placeholder="Select tenancy" />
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

                <div className="relative min-w-48 flex-1">

                    <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />

                    <Input
                        className="pl-9"
                        placeholder="Search compartments..."
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                    />

                </div>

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
                            "ACTIVE",
                            "CREATING",
                            "UPDATING",
                            "DELETING",
                            "DELETED",
                            "INACTIVE",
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

                <div className="flex gap-1 rounded-md border p-1">

                    <Button
                        size="sm"
                        variant={view === "grid" ? "secondary" : "ghost"}
                        onClick={() => setView("grid")}
                    >
                        <LayoutGrid className="size-4" />
                        Grid
                    </Button>

                    <Button
                        size="sm"
                        variant={view === "tree" ? "secondary" : "ghost"}
                        onClick={() => setView("tree")}
                    >
                        <FolderTree className="size-4" />
                        Tree
                    </Button>

                </div>

            </div>

            {isLoading ? (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {Array.from({ length: 6 }).map((_, index) => (

                        <Skeleton
                            key={index}
                            className="h-64 rounded-xl"
                        />

                    ))}

                </div>

            ) : error ? (

                <div className="space-y-3 rounded-xl border p-10 text-center">

                    <p className="text-destructive">
                        {getErrorMessage(error)}
                    </p>

                    <Button
                        variant="outline"
                        onClick={() => void refetch()}
                    >
                        Retry
                    </Button>

                </div>

            ) : view === "tree" ? (

                !selectedTenancy ? (

                    <div className="rounded-xl border border-dashed p-12 text-center text-muted-foreground">
                        Select a tenancy to view its compartment hierarchy.
                    </div>

                ) : treeQuery.isLoading ? (

                    <Skeleton className="h-64 w-full" />

                ) : treeQuery.error ? (

                    <div className="rounded-xl border p-8 text-destructive">
                        {getErrorMessage(treeQuery.error)}
                    </div>

                ) : (

                    <CompartmentTree
                        nodes={filterTree(treeQuery.currentData ?? [])}
                        onCreateChild={createChild}
                    />

                )

            ) : filtered.length === 0 ? (

                <div className="rounded-xl border border-dashed py-16 text-center">

                    <FolderTree className="mx-auto mb-3 size-10 text-muted-foreground" />

                    <h3 className="font-semibold">
                        No compartments found
                    </h3>

                    <p className="mt-2 text-sm text-muted-foreground">
                        Select a tenancy and synchronize its compartments.
                    </p>

                </div>

            ) : (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {filtered.map((item) => (

                        <CompartmentCard
                            key={`${item.tenancyId}:${item.compartmentId}`}
                            compartment={item}

                            tenancyName={
                                tenancies.find(
                                    (tenancy) =>
                                        tenancy.tenancyId === item.tenancyId,
                                )?.accountName
                            }

                            path={getCompartmentPath(
                                item,
                                compartments.filter(
                                    (candidate) =>
                                        candidate.tenancyId === item.tenancyId,
                                ),
                            )}

                            childCount={
                                compartments.filter(
                                    (child) =>
                                        child.tenancyId === item.tenancyId &&
                                        child.parentCompartmentId === item.compartmentId &&
                                        child.lifecycleState !== "DELETED",
                                ).length
                            }
                        />

                    ))}

                </div>

            )}

            {selectedTenancy && (

                <CompartmentFormModal
                    open={createOpen}
                    onOpenChange={setCreateOpen}
                    tenancyId={tenancyId}
                    parentCompartmentId={parentId || tenancyId}
                />

            )}

        </div>
    );
}