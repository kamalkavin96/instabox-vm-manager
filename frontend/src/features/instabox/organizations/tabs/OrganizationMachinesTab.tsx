import {
    Server,
    RefreshCw,
    ArrowRight,
    AlertCircle,
} from "lucide-react";

import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { cn } from "@/lib/utils";

import OrganizationSection from
    "../components/OrganizationSection";

import MachineStatusBadge from
    "../../machines/components/MachineStatusBadge";

import {
    useGetMachinesQuery,
} from "../../machines/services/machineApi";

import type {
    OrganizationTabProps,
} from "../types/organizationWorkspace.types";

export default function OrganizationMachinesTab({
    organization,
}: Readonly<OrganizationTabProps>) {

    const {
        data: machines = [],
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetMachinesQuery(undefined, {
        refetchOnMountOrArgChange: true,
    });

    const organizationMachines = machines.filter(
        (machine) =>
            String(machine.organizationId) ===
                String(organization.organizationId) ||
            String(machine.organizationId) ===
                String(organization.id)
    );

    return (
        <OrganizationSection
            title="Virtual Machines"
            description={`${organizationMachines.length} machines in this organization`}
            icon={Server}

            actions={
                <>
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={isFetching}
                        onClick={() => void refetch()}
                    >
                        <RefreshCw
                            className={cn(
                                "size-4",
                                isFetching && "animate-spin"
                            )}
                        />

                        Refresh
                    </Button>

                    <Button
                        variant="outline"
                        size="sm"
                        asChild
                    >
                        <Link
                            to={`/instabox/machines?organizationId=${encodeURIComponent(
                                organization.organizationId
                            )}`}
                        >
                            View All

                            <ArrowRight className="size-4" />
                        </Link>
                    </Button>
                </>
            }

            contentClassName="p-0"
        >
            {isLoading ? (

                <div className="space-y-3 p-4">
                    {Array.from({ length: 4 }).map((_, index) => (
                        <Skeleton
                            key={index}
                            className="h-14 w-full"
                        />
                    ))}
                </div>

            ) : isError ? (

                <div className="
                    flex min-h-48 flex-col
                    items-center justify-center gap-3
                ">
                    <AlertCircle className="size-7 text-destructive" />

                    <p className="text-sm text-muted-foreground">
                        Failed to load machines.
                    </p>

                    <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void refetch()}
                    >
                        Retry
                    </Button>
                </div>

            ) : organizationMachines.length === 0 ? (

                <div className="
                    flex min-h-48 flex-col
                    items-center justify-center gap-3
                ">
                    <Server className="
                        size-9 text-muted-foreground
                    " />

                    <p className="text-sm text-muted-foreground">
                        No machines found in this organization.
                    </p>
                </div>

            ) : (

                <div className="divide-y divide-border">

                    {organizationMachines.map((machine) => (

                        <Link
                            key={machine.machineId}
                            to={`/instabox/machines/${encodeURIComponent(
                                machine.machineId
                            )}`}
                            className="
                                flex items-center gap-3
                                px-5 py-3
                                transition-colors
                                hover:bg-muted/50
                            "
                        >
                            <div className="
                                flex size-9 shrink-0
                                items-center justify-center
                                rounded-md bg-primary/10
                                text-primary
                            ">
                                <Server className="size-4" />
                            </div>

                            <div className="min-w-0 flex-1">

                                <div className="
                                    truncate text-sm font-medium
                                ">
                                    {machine.name || "Unnamed Machine"}
                                </div>

                                <div className="
                                    truncate font-mono text-xs
                                    text-muted-foreground
                                ">
                                    {machine.machineId}
                                </div>

                            </div>

                            <MachineStatusBadge
                                state={machine.state}
                            />

                            <ArrowRight className="
                                size-4 shrink-0
                                text-muted-foreground
                            " />

                        </Link>

                    ))}

                </div>

            )}
        </OrganizationSection>
    );
}