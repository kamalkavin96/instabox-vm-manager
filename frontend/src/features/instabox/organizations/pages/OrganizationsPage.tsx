import { useState } from "react";

import {
    Building2,
    Server,
    RefreshCw,
    Search,
    Plus,
    AlertCircle,
} from "lucide-react";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import OrganizationTable from "../components/OrganizationTable";
import CreateOrganizationDialog from "../components/CreateOrganizationDialog";
import { useGetOrganizationsQuery, useSyncOrganizationsMutation } from "../services/organizationApi";
import { toast } from "sonner";

export default function OrganizationsPage() {

    const [search, setSearch] = useState("");
    const [createDialogOpen, setCreateDialogOpen] = useState(false);

    const {
        data: organizations = [],
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetOrganizationsQuery(undefined, {
        refetchOnFocus: true,
        refetchOnReconnect: true,
    });

    const [
        syncOrganizations,
        {
            isLoading: isSyncing,
            isError: isSyncError,
        },
    ] = useSyncOrganizationsMutation();

    const handleSyncOrganizations = () => {
        toast.promise(syncOrganizations().unwrap(), {
            loading: "Synchronizing organizations...",
            success: "Organizations synchronized successfully",
            error: "Failed to synchronize organizations",
        });
    };

    const totalOrganizations = organizations.length;

    const totalMachines = organizations.reduce(
        (total, organization) =>
            total + (organization.machineCount ?? 0),
        0
    );

    const query = search.trim().toLowerCase();

    const filteredOrganizations = organizations.filter(
        (organization) =>

            [
                organization.organizationName,
                organization.organizationId,
                organization.id,
                organization.machineCount,
            ].some((value) =>
                String(value ?? "")
                    .toLowerCase()
                    .includes(query)
            )
    );

    return (

        <>

            <AppPageHeader
                title="Organizations"
                icon={<Building2 className="size-6 text-primary" />}
                metadata={
                    <div className="flex flex-wrap items-center gap-4">
                        <div className="flex items-center gap-1.5">
                            <Building2 className="size-3.5 text-muted-foreground" />
                            <span className="font-semibold text-foreground">
                                {totalOrganizations}
                            </span>
                            <span>Total</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <Server className="size-3.5 text-muted-foreground" />
                            <span className="font-semibold text-foreground">
                                {totalMachines}
                            </span>
                            <span>Machines</span>
                        </div>
                    </div>
                }
                actions={
                    <>
                        <Button
                            variant="outline"
                            disabled={isFetching}
                            onClick={() => void refetch()}
                        >
                            <RefreshCw className={cn("size-4", isFetching && "animate-spin")} />
                            Refresh
                        </Button>

                        <Button
                            variant="outline"
                            onClick={handleSyncOrganizations}
                        >
                            <RefreshCw className={cn("size-4", isSyncing && "animate-spin")} />
                            Sync All
                        </Button>

                        <Button onClick={() => setCreateDialogOpen(true)}>
                            <Plus className="size-4" />
                            Add Organization
                        </Button>
                    </>
                }
            />

            {/* Search Toolbar */}

            <div className="
                mb-4 flex flex-wrap
                items-center justify-between gap-3
            ">

                <div className="relative w-full max-w-sm">

                    <Search className="
                        absolute left-3 top-1/2
                        size-4 -translate-y-1/2
                        text-muted-foreground
                    " />

                    <Input
                        type="search"
                        aria-label="Search organizations"
                        placeholder="Search organizations..."
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                        className="pl-9"
                    />

                </div>

                <span className="text-xs text-muted-foreground">

                    Showing{" "}

                    <span className="font-semibold text-foreground">

                        {filteredOrganizations.length}

                    </span>

                    {" "}of {totalOrganizations} organizations

                </span>

            </div>

            {/* Error State */}

            {isError && (

                <div className="
                    mb-4 flex flex-wrap items-center
                    gap-3 rounded-md
                    border border-destructive/30
                    bg-destructive/5 p-4
                ">

                    <AlertCircle className="size-5 text-destructive" />

                    <div className="flex-1">

                        <p className="font-semibold text-destructive">

                            Failed to load organizations

                        </p>

                        <p className="text-xs text-muted-foreground">

                            Check the backend connection and try again.

                        </p>

                    </div>

                    <Button
                        variant="outline"
                        disabled={isFetching}
                        onClick={() => void refetch()}
                    >

                        Retry

                    </Button>

                </div>

            )}

            {/* Organization Table */}

            {(!isError || organizations.length > 0) && (

                <OrganizationTable
                    organizations={filteredOrganizations}
                    loading={isLoading}
                />

            )}

            {/* Create Organization */}

            <CreateOrganizationDialog
                open={createDialogOpen}
                onOpenChange={setCreateDialogOpen}
            />

        </>

    );

}