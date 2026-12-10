import {
    useId,
    useState,
    type FormEvent,
} from "react";

import {
    Power,
    PowerOff,
    Trash2,
    Loader2,
    AlertTriangle,
} from "lucide-react";

import { toast } from "sonner";

import AppModal from "@/components/common/AppModal";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    AivenServiceStatusBadge,
} from "../../components/AivenServiceStatusBadge";

import {
    AivenServiceTypeBadge,
} from "../../components/AivenServiceTypeBadge";

import {
    getAivenErrorMessage,
} from "../../utils/aivenError.utils";

import {
    useServiceLifecycle,
} from "../hooks/useServiceLifecycle";

import {
    AIVEN_SERVICE_LIFECYCLE_CONFIG,
    type AivenServiceLifecycleOperation,
} from "../types/aivenServiceLifecycle.types";

import type {
    AivenService,
} from "../types/aivenService.types";


interface ServiceLifecycleDialogProps {

    open: boolean;

    service: AivenService;

    credentialId: number;

    operation: AivenServiceLifecycleOperation;

    onClose: () => void;

    onCompleted?: (
        operation: AivenServiceLifecycleOperation,
    ) => void;
}


const OPERATION_ICONS = {

    "power-on": Power,

    "power-off": PowerOff,

    delete: Trash2,

};


export function ServiceLifecycleDialog(
    props: ServiceLifecycleDialogProps,
) {

    if (!props.open) return null;


    return (
        <ServiceLifecycleContent
            key={JSON.stringify([
                props.credentialId,
                props.service.id,
                props.operation,
            ])}
            {...props}
        />
    );
}


function ServiceLifecycleContent({
    open,
    service,
    credentialId,
    operation,
    onClose,
    onCompleted,
}: ServiceLifecycleDialogProps) {

    const formId = useId();

    const [confirmation, setConfirmation] =
        useState("");

    const [errorMessage, setErrorMessage] =
        useState<string | null>(null);


    const {

        execute,

        isBusy,

        isValidating,

    } = useServiceLifecycle();


    const config =
        AIVEN_SERVICE_LIFECYCLE_CONFIG[operation];

    const Icon = OPERATION_ICONS[operation];


    const confirmationValid =

        !config.requiresTypedConfirmation ||

        confirmation === service.serviceName;


    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {

        event.preventDefault();

        if (
            isBusy ||
            !confirmationValid
        ) return;


        setErrorMessage(null);


        try {

            await execute({

                credentialId,

                service,

                operation,

                confirmation,

            });

        } catch (error) {

            const message =
                error instanceof Error

                    ? error.message

                    : getAivenErrorMessage(error);


            setErrorMessage(message);

            toast.error(message);

            return;

        }


        toast.success(config.successMessage);

        onClose();

        onCompleted?.(operation);
    }


    return (
        <AppModal
            open={open}
            onClose={onClose}
            title={config.title}
            description={service.serviceName}
            icon={<Icon className="size-5" />}
            busy={isBusy}
            width={560}
            height={580}
            footer={

                <div className="flex justify-end gap-2">

                    <Button
                        type="button"
                        variant="outline"
                        disabled={isBusy}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>


                    <Button
                        type="submit"
                        form={formId}
                        variant={
                            config.destructive
                                ? "destructive"
                                : "default"
                        }
                        disabled={
                            isBusy ||
                            !confirmationValid
                        }
                    >

                        {isBusy

                            ? (
                                <Loader2 className="size-4 animate-spin" />
                            )

                            : (
                                <Icon className="size-4" />
                            )

                        }


                        {isValidating

                            ? "Validating..."

                            : isBusy

                                ? "Processing..."

                                : config.confirmLabel

                        }

                    </Button>

                </div>

            }
        >

            <form
                id={formId}
                onSubmit={handleSubmit}
                className="space-y-5"
            >

                {/* Service information */}

                <div className="space-y-3 rounded-lg border bg-muted/30 p-4">

                    <p className="break-all font-semibold">
                        {service.serviceName}
                    </p>

                    <div className="flex flex-wrap gap-2">

                        <AivenServiceTypeBadge
                            type={service.serviceType}
                        />

                        <AivenServiceStatusBadge
                            status={service.state}
                        />

                    </div>

                    <dl className="space-y-2 text-sm">

                        <div className="flex justify-between gap-3">

                            <dt className="text-muted-foreground">
                                Organization
                            </dt>

                            <dd className="break-all text-right">
                                {service.organizationId}
                            </dd>

                        </div>

                        <div className="flex justify-between gap-3">

                            <dt className="text-muted-foreground">
                                Project
                            </dt>

                            <dd className="break-all text-right">
                                {service.projectId}
                            </dd>

                        </div>

                        <div className="flex justify-between gap-3">

                            <dt className="text-muted-foreground">
                                Plan
                            </dt>

                            <dd>
                                {service.plan ?? "—"}
                            </dd>

                        </div>

                    </dl>

                </div>


                {/* Warning */}

                <div
                    className={
                        config.destructive

                            ? "flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4"

                            : "flex items-start gap-3 rounded-lg border bg-muted/30 p-4"
                    }
                >

                    <AlertTriangle
                        className={
                            config.destructive

                                ? "mt-0.5 size-5 shrink-0 text-destructive"

                                : "mt-0.5 size-5 shrink-0 text-amber-600"
                        }
                    />

                    <p className="text-sm">
                        {config.description}
                    </p>

                </div>


                {/* Typed confirmation */}

                {config.requiresTypedConfirmation && (

                    <div className="space-y-2">

                        <Label htmlFor={`${formId}-confirmation`}>

                            Type the service name to confirm

                        </Label>

                        <div className="break-all rounded-md border bg-muted px-3 py-2 font-mono text-sm">

                            {service.serviceName}

                        </div>

                        <Input
                            id={`${formId}-confirmation`}
                            value={confirmation}
                            disabled={isBusy}
                            autoComplete="off"
                            spellCheck={false}
                            placeholder="Enter exact service name"
                            onChange={(event) => {

                                setConfirmation(
                                    event.target.value,
                                );

                                setErrorMessage(null);

                            }}
                        />

                        {confirmation &&
                            !confirmationValid && (

                                <p className="text-xs text-destructive">

                                    Service name does not match.

                                </p>

                            )}

                    </div>

                )}


                {/* Error information */}

                {errorMessage && (

                    <div
                        role="alert"
                        className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
                    >

                        {errorMessage}

                    </div>

                )}


                <p className="text-xs text-muted-foreground">

                    The current service state and termination
                    protection will be checked before executing
                    this operation.

                </p>

            </form>

        </AppModal>
    );
}