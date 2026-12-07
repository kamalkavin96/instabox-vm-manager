import { useMemo, useState } from "react";

import {
    Cloud,
    Plus,
    RefreshCw,
    Search,
    LayoutGrid,
} from "lucide-react";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
} from "../api/oracleTenancyApi";

import {
    getErrorMessage,
    getRegionLabel,
} from "../utils/tenancy.utils";

import TenancyCard from "../components/TenancyCard";
import TenancyStats from "../components/TenancyStats";
import TenancyFormModal from "../components/TenancyFormModal";

export default function OracleTenanciesPage() {

    const [createOpen, setCreateOpen] = useState(false);

    const [search, setSearch] = useState("");

    const [region, setRegion] = useState("all");

    const [status, setStatus] = useState("all");

    const {
        data,
        isLoading,
        isFetching,
        error,
        refetch,
    } = useGetOracleTenanciesQuery();

    const tenancies = data ?? [];

    const regions = useMemo(
        () => [...new Set(tenancies.map((item) => item.region))],
        [tenancies],
    );

    const filteredTenancies = useMemo(() => {

        const term = search.trim().toLowerCase();

        return tenancies.filter((tenancy) => {

            const matchesSearch = [
                tenancy.accountName,
                tenancy.tenancyName,
                tenancy.tenancyId,
                tenancy.userId,
                tenancy.region,
            ].some((value) =>
                value?.toLowerCase().includes(term),
            );

            const matchesRegion =
                region === "all" ||
                tenancy.region === region;

            const matchesStatus =
                status === "all" ||
                (
                    status === "verified" &&
                    tenancy.credentialsVerified
                ) ||
                (
                    status === "unverified" &&
                    !tenancy.credentialsVerified
                );

            return (
                matchesSearch &&
                matchesRegion &&
                matchesStatus
            );
        });

    }, [tenancies, search, region, status]);

    return (
        <div className="space-y-6">

            <AppPageHeader
                title="Oracle Tenancies"
                subtitle="Manage Oracle Cloud accounts and API signing credentials"
                actions={
                    <div className="flex gap-2">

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

                        <Button
                            onClick={() => setCreateOpen(true)}
                        >
                            <Plus className="size-4" />
                            Register Tenancy
                        </Button>

                    </div>
                }
            />

            {isLoading ? (

                <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">

                    {Array.from({ length: 4 }).map((_, index) => (
                        <Skeleton
                            key={index}
                            className="h-24 rounded-xl"
                        />
                    ))}

                </div>

            ) : (

                <TenancyStats tenancies={tenancies} />

            )}

            {/* Search and filters */}

            <div className="flex flex-wrap items-center gap-3">

                <div className="relative min-w-60 flex-1">

                    <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />

                    <Input
                        className="pl-9"
                        placeholder="Search tenancy name, OCID or region..."
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                    />

                </div>

                <Select
                    value={region}
                    onValueChange={setRegion}
                >
                    <SelectTrigger className="w-48">
                        <SelectValue placeholder="Region" />
                    </SelectTrigger>

                    <SelectContent>

                        <SelectItem value="all">
                            All Regions
                        </SelectItem>

                        {regions.map((item) => (

                            <SelectItem
                                key={item}
                                value={item}
                            >
                                {getRegionLabel(item)}
                            </SelectItem>

                        ))}

                    </SelectContent>

                </Select>

                <Select
                    value={status}
                    onValueChange={setStatus}
                >
                    <SelectTrigger className="w-40">
                        <SelectValue placeholder="Status" />
                    </SelectTrigger>

                    <SelectContent>

                        <SelectItem value="all">
                            All Statuses
                        </SelectItem>

                        <SelectItem value="verified">
                            Verified
                        </SelectItem>

                        <SelectItem value="unverified">
                            Unverified
                        </SelectItem>

                    </SelectContent>

                </Select>

            </div>

            <div className="flex items-center gap-2 text-sm text-muted-foreground">

                <LayoutGrid className="size-4" />

                Showing {filteredTenancies.length} of {tenancies.length} tenancies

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

                <div className="space-y-4 rounded-xl border border-destructive/30 p-10 text-center">

                    <p className="text-destructive">
                        {getErrorMessage(
                            error,
                            "Unable to load Oracle tenancies",
                        )}
                    </p>

                    <Button
                        variant="outline"
                        onClick={() => void refetch()}
                    >
                        Retry
                    </Button>

                </div>

            ) : tenancies.length === 0 ? (

                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-20 text-center">

                    <div className="mb-4 rounded-full bg-muted p-5">
                        <Cloud className="size-10 text-muted-foreground" />
                    </div>

                    <h3 className="text-lg font-semibold">
                        No Oracle tenancies registered
                    </h3>

                    <p className="mt-2 max-w-md text-sm text-muted-foreground">
                        Register your first Oracle Cloud tenancy
                        to manage compartments, compute instances
                        and databases.
                    </p>

                    <Button
                        className="mt-5"
                        onClick={() => setCreateOpen(true)}
                    >
                        <Plus className="size-4" />
                        Register Tenancy
                    </Button>

                </div>

            ) : filteredTenancies.length === 0 ? (

                <div className="rounded-xl border border-dashed py-16 text-center">

                    <Search className="mx-auto mb-3 size-8 text-muted-foreground" />

                    <p className="font-medium">
                        No matching tenancies
                    </p>

                    <Button
                        className="mt-3"
                        variant="outline"
                        onClick={() => {
                            setSearch("");
                            setRegion("all");
                            setStatus("all");
                        }}
                    >
                        Clear Filters
                    </Button>

                </div>

            ) : (

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                    {filteredTenancies.map((tenancy) => (

                        <TenancyCard
                            key={tenancy.tenancyId}
                            tenancy={tenancy}
                        />

                    ))}

                </div>

            )}

            <TenancyFormModal
                open={createOpen}
                onOpenChange={setCreateOpen}
            />

        </div>
    );
}