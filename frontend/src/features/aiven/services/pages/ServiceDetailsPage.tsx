import { useParams } from "react-router-dom";

import { skipToken } from "@reduxjs/toolkit/query";

import {
    useGetAivenServiceQuery,
} from "../services/aivenServiceApi";



import ServiceDetailsHeader from "../components/ServiceDetailsHeader";
import ServiceDetailsSkeleton from "../components/ServiceDetailsSkeleton";
import ServiceDetailsError from "../components/ServiceDetailsError";
import ServiceWorkspaceTabs from "../components/ServiceWorkspaceTabs";
import { useServiceTab } from "../hook/useServiceTab";


export default function ServiceDetailsPage() {

    const { projectId, serviceName } = useParams<{
        projectId: string;
        serviceName: string;
    }>();

    const validId = Boolean(
        projectId?.trim() && serviceName?.trim(),
    );

    const {
        currentData: service,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetAivenServiceQuery(

        validId && projectId && serviceName
            ? {
                projectId,
                serviceName,
            }
            : skipToken,

        {
            refetchOnFocus: true,
            refetchOnReconnect: true,
        },
    );

    const {
        activeTab,
        setActiveTab,
    } = useServiceTab();


    // Loading State

    if (isLoading || (isFetching && !service)) {

        return <ServiceDetailsSkeleton />;
    }


    // Invalid ID or Service Not Found

    if (!validId || !service) {

        return (
            <ServiceDetailsError

                validId={validId}

                fetching={isFetching}

                error={error}

                onRetry={() => {

                    if (validId) {
                        void refetch();
                    }

                }}

            />
        );
    }


    // Service Workspace

    return (
        <div className="
            flex h-full min-h-0 min-w-0
            flex-col overflow-hidden
        ">

            <ServiceDetailsHeader

                key={service.id}

                service={service}

                fetching={isFetching}

                onRefresh={() => void refetch()}

            />


            {isError && (

                <div
                    role="alert"
                    className="
                        mb-2 shrink-0 rounded-md
                        border border-destructive/20
                        bg-destructive/5 px-3 py-2
                        text-xs text-destructive
                    "
                >
                    Refresh failed. Showing cached service details.
                </div>

            )}


            <ServiceWorkspaceTabs

                key={service.id}

                service={service}

                activeTab={activeTab}

                onTabChange={setActiveTab}

            />

        </div>
    );
}