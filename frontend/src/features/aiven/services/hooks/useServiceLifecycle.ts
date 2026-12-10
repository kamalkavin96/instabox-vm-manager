import {
    useRef,
    useState,
} from "react";

import {
    useLazyGetAivenServiceQuery,
    usePowerOnAivenServiceMutation,
    usePowerOffAivenServiceMutation,
    useDeleteAivenServiceMutation,
} from "../services/aivenServiceApi";

import {
    canPowerOnService,
    canPowerOffService,
    canDeleteService,
    getLiveServiceArgs,
    normalizeServiceState,
} from "../utils/aivenService.utils";

import type {
    AivenService,
} from "../types/aivenService.types";

import type {
    AivenServiceLifecycleOperation,
} from "../types/aivenServiceLifecycle.types";


interface ExecuteLifecycleArgs {

    credentialId: number;

    service: AivenService;

    operation: AivenServiceLifecycleOperation;

    confirmation?: string;
}


export function getLifecycleBlockReason(
    service: AivenService,
    operation: AivenServiceLifecycleOperation,
): string | null {

    const state =
        normalizeServiceState(service.state);


    if (operation === "power-on") {

        return canPowerOnService(service)

            ? null

            : `Cannot power on a service in ${state} state.`;

    }


    if (service.terminationProtection === true) {

        return "Termination protection is enabled.";

    }


    if (service.terminationProtection == null) {

        return "Termination protection status is unknown.";

    }


    if (operation === "power-off") {

        return canPowerOffService(service)

            ? null

            : `Cannot power off a service in ${state} state.`;

    }


    return canDeleteService(service)

        ? null

        : `Cannot delete a service in ${state} state.`;
}


export function useServiceLifecycle() {

    const executing = useRef(false);

    const [activeOperation, setActiveOperation] =
        useState<AivenServiceLifecycleOperation | null>(
            null,
        );


    const [
        fetchLiveService,
        { isFetching: isValidating },
    ] = useLazyGetAivenServiceQuery();


    const [
        powerOn,
        { isLoading: isPoweringOn },
    ] = usePowerOnAivenServiceMutation();


    const [
        powerOff,
        { isLoading: isPoweringOff },
    ] = usePowerOffAivenServiceMutation();


    const [
        deleteService,
        { isLoading: isDeleting },
    ] = useDeleteAivenServiceMutation();


    const isBusy =
        activeOperation !== null ||
        isValidating ||
        isPoweringOn ||
        isPoweringOff ||
        isDeleting;


    async function execute({
        credentialId,
        service,
        operation,
        confirmation,
    }: ExecuteLifecycleArgs): Promise<void> {

        if (executing.current) {

            throw new Error(
                "A lifecycle operation is already running.",
            );

        }


        if (
            !Number.isSafeInteger(credentialId) ||
            credentialId <= 0
        ) {

            throw new Error(
                "Select a valid credential.",
            );

        }


        if (
            operation !== "power-on" &&
            confirmation !== service.serviceName
        ) {

            throw new Error(
                "Confirmation must exactly match the service name.",
            );

        }


        executing.current = true;

        setActiveOperation(operation);


        try {

            const args = getLiveServiceArgs(
                credentialId,
                service,
            );


            // Always request fresh service details.

            const liveService =
                await fetchLiveService(
                    args,
                    false,
                ).unwrap();


            // Verify resource identity.

            if (
                liveService.organizationId !==
                    service.organizationId ||

                liveService.projectId !==
                    service.projectId ||

                liveService.serviceName !==
                    service.serviceName
            ) {

                throw new Error(
                    "Service identity validation failed.",
                );

            }


            // Validate actual provider state.

            const blockReason =
                getLifecycleBlockReason(
                    liveService,
                    operation,
                );


            if (blockReason) {

                throw new Error(blockReason);

            }


            switch (operation) {

                case "power-on":

                    await powerOn(args).unwrap();

                    break;


                case "power-off":

                    await powerOff({

                        ...args,

                        confirmation:
                            confirmation!,

                    }).unwrap();

                    break;


                case "delete":

                    await deleteService({

                        ...args,

                        confirmation:
                            confirmation!,

                    }).unwrap();

                    break;

            }

        } finally {

            executing.current = false;

            setActiveOperation(null);

        }
    }


    return {

        execute,

        activeOperation,

        isBusy,

        isValidating,

        isPoweringOn,

        isPoweringOff,

        isDeleting,

    };
}