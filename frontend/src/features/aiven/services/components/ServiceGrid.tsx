import type { ReactNode } from "react";

import { Server, RefreshCw } from "lucide-react";

import { AppEmptyState } from "@/components/common/AppEmptyState";
import { AppErrorState } from "@/components/common/AppErrorState";

import { Skeleton } from "@/components/ui/skeleton";

import { ServiceCard } from "./ServiceCard";

import type {
    AivenService,
} from "../types/aivenService.types";

import type {
    AivenNormalizedError,
} from "../../types/aiven.error.types";


interface ServiceGridProps {

    services: readonly AivenService[];

    isLoading?: boolean;

    isFetching?: boolean;

    error?: AivenNormalizedError | null;

    onRetry?: () => void;

    renderActions?: (
        service: AivenService,
    ) => ReactNode;
}


export function ServiceGrid({
    services,
    isLoading = false,
    isFetching = false,
    error,
    onRetry,
    renderActions,
}: ServiceGridProps) {

    if (
        (isLoading || isFetching) &&
        services.length === 0
    ) {

        return (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">

                {Array.from({ length: 8 }).map(
                    (_, index) => (

                        <div
                            key={index}
                            className="space-y-4 rounded-lg border p-4"
                        >

                            <div className="flex gap-3">

                                <Skeleton className="size-10 rounded-lg" />

                                <div className="flex-1 space-y-2">

                                    <Skeleton className="h-4 w-3/4" />

                                    <Skeleton className="h-3 w-1/2" />

                                </div>

                            </div>

                            <Skeleton className="h-6 w-40" />

                            <Skeleton className="h-20 w-full" />

                            <Skeleton className="h-4 w-full" />

                            <Skeleton className="h-4 w-full" />

                            <Skeleton className="h-4 w-2/3" />

                        </div>

                    ),
                )}

            </div>
        );
    }


    if (error && services.length === 0) {

        return (
            <AppErrorState
                title={error.title}
                description={error.message}
                errorCode={error.status}
                onRetry={onRetry}
                isRetrying={isFetching}
            />
        );
    }


    if (services.length === 0) {

        return (
            <AppEmptyState
                icon={Server}
                title="No services found"
                description="Synchronize services or change your filters."
                bordered
            />
        );
    }


    return (
        <div className="space-y-3">

            {isFetching && (

                <div
                    role="status"
                    className="flex items-center gap-2 text-xs text-muted-foreground"
                >
                    <RefreshCw className="size-3 animate-spin" />

                    Refreshing services...
                </div>

            )}


            {error && (

                <div
                    role="alert"
                    className="rounded-md border border-destructive/30 p-3 text-sm text-destructive"
                >
                    {error.message}
                </div>

            )}


            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">

                {services.map((service) => (

                    <ServiceCard
                        key={service.id}
                        service={service}
                        actions={renderActions?.(service)}
                    />

                ))}

            </div>

        </div>
    );
}