import { useParams } from "react-router-dom";

import { skipToken } from "@reduxjs/toolkit/query";

import {
    useGetMachineByIdQuery,
} from "../services/machineApi";

import {
    useMachineTab,
} from "../hooks/useMachineTab";

import MachineDetailsHeader from "../components/MachineDetailsHeader";
import MachineDetailsSkeleton from "../components/MachineDetailsSkeleton";
import MachineDetailsError from "../components/MachineDetailsError";
import MachineWorkspaceTabs from "../components/MachineWorkspaceTabs";

export default function MachineDetailsPage() {

    const { machineId } = useParams<{ machineId: string }>();


    console.log("test");
    console.log(machineId);

    const validId = Boolean(machineId?.trim());

    const {
        currentData: machine,
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetMachineByIdQuery(
        validId && machineId ? machineId : skipToken,
        {
            refetchOnFocus: true,
            refetchOnReconnect: true,
        }
    );

    const {
        activeTab,
        setActiveTab,
    } = useMachineTab();

    // Loading State

    if (isLoading || (isFetching && !machine)) {
        return <MachineDetailsSkeleton />;
    }

    // Invalid ID or Machine Not Found

    if (!validId || !machine) {

        return (
            <MachineDetailsError
                validId={validId}
                fetching={isFetching}
                onRetry={() => void refetch()}
            />
        );
    }

    // Machine Workspace

    return (
        <div className="
            flex h-full min-h-0 min-w-0
            flex-col overflow-hidden
        ">

            <MachineDetailsHeader
                machine={machine}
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
                    Refresh failed. Showing cached machine details.
                </div>
            )}

            <MachineWorkspaceTabs
                key={machine.machineId}
                machine={machine}
                activeTab={activeTab}
                onTabChange={setActiveTab}
            />

        </div>
    );
}