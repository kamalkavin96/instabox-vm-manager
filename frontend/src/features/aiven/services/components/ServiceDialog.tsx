import {
    useId,
    useRef,
    useState,
    type FormEvent,
} from "react";

import {
    Server,
    Loader2,
    AlertTriangle,
} from "lucide-react";

import { toast } from "sonner";

import AppModal from "@/components/common/AppModal";

import { Button } from "@/components/ui/button";

import { ServiceForm } from "./ServiceForm";

import {
    useCreateAivenServiceMutation,
    useUpdateAivenServiceMutation,
} from "../services/aivenServiceApi";

import {
    createServiceFormValues,
    validateServiceForm,
    buildServiceCreateRequest,
    buildServiceUpdateRequest,
    type ServiceFormValues,
    type ServiceFormErrors,
} from "../utils/aivenServiceValidation.utils";

import {
    getAivenErrorMessage,
} from "../../utils/aivenError.utils";

import type {
    AivenService,
    AivenSupportedServiceType,
} from "../types/aivenService.types";


interface ServiceDialogProps {

    open: boolean;

    credentialId: number;

    organizationId: string;

    projectId: string;

    service?: AivenService;

    defaultServiceType?: AivenSupportedServiceType;

    onClose: () => void;

    onSaved?: (service: AivenService) => void;
}


export function ServiceDialog(
    props: ServiceDialogProps,
) {

    if (!props.open) return null;

    return (
        <ServiceDialogContent
            key={JSON.stringify([
                props.credentialId,
                props.organizationId,
                props.projectId,
                props.service?.serviceName ?? "create",
            ])}
            {...props}
        />
    );
}


function ServiceDialogContent({
    open,
    credentialId,
    organizationId,
    projectId,
    service,
    defaultServiceType,
    onClose,
    onSaved,
}: ServiceDialogProps) {

    const formId = useId();

    const submitting = useRef(false);

    const isEdit = service !== undefined;


    const [values, setValues] = useState(
        () => createServiceFormValues(
            service,
            defaultServiceType,
        ),
    );

    const [errors, setErrors] =
        useState<ServiceFormErrors>({});

    const [confirmed, setConfirmed] =
        useState(false);


    const [
        createService,
        { isLoading: isCreating },
    ] = useCreateAivenServiceMutation();

    const [
        updateService,
        { isLoading: isUpdating },
    ] = useUpdateAivenServiceMutation();


    const busy = isCreating || isUpdating;


    function handleChange<
        K extends keyof ServiceFormValues
    >(
        key: K,
        value: ServiceFormValues[K],
    ) {

        setValues((previous) => ({

            ...previous,

            [key]: value,

        }));

        setErrors((previous) => ({

            ...previous,

            [key]: undefined,

        }));

        setConfirmed(false);
    }


    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {

        event.preventDefault();

        if (
            submitting.current ||
            !confirmed
        ) return;


        const validationErrors =
            validateServiceForm(values, isEdit);

        setErrors(validationErrors);

        if (Object.keys(validationErrors).length) {

            toast.error(
                "Please correct the highlighted fields.",
            );

            return;
        }


        submitting.current = true;

        try {

            let result: AivenService;

            if (service) {

                const request =
                    buildServiceUpdateRequest(
                        values,
                        service,
                    );

                if (!Object.keys(request).length) {

                    toast.info("No changes to save.");

                    return;
                }

                result = await updateService({

                    credentialId,

                    organizationId,

                    projectId,

                    serviceName:
                        service.serviceName,

                    request,

                }).unwrap();

            } else {

                result = await createService({

                    credentialId,

                    organizationId,

                    projectId,

                    request:
                        buildServiceCreateRequest(
                            values,
                        ),

                }).unwrap();

            }


            toast.success(
                isEdit
                    ? "Service updated"
                    : "Service created",
            );

            onSaved?.(result);

            onClose();

        } catch (error) {

            toast.error(
                getAivenErrorMessage(error),
            );

        } finally {

            submitting.current = false;

        }
    }


    return (
        <AppModal
            open={open}
            onClose={onClose}
            title={
                isEdit
                    ? "Edit Service"
                    : "Create Service"
            }
            description="Configure your Aiven cloud service."
            icon={<Server className="size-5" />}
            busy={busy}
            width={800}
            height={760}
            footer={

                <div className="flex justify-end gap-2">

                    <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        type="submit"
                        form={formId}
                        disabled={busy || !confirmed}
                    >

                        {busy && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        {isEdit
                            ? "Save Changes"
                            : "Create Service"}

                    </Button>

                </div>

            }
        >

            <div className="space-y-4">

                <div className="grid gap-3 rounded-lg border bg-muted/30 p-4 text-sm sm:grid-cols-2">

                    <div className="min-w-0">

                        <p className="text-xs text-muted-foreground">
                            Organization
                        </p>

                        <p className="break-all font-medium">
                            {organizationId}
                        </p>

                    </div>

                    <div className="min-w-0">

                        <p className="text-xs text-muted-foreground">
                            Project
                        </p>

                        <p className="break-all font-medium">
                            {projectId}
                        </p>

                    </div>

                </div>


                <ServiceForm
                    formId={formId}
                    values={values}
                    errors={errors}
                    isEdit={isEdit}
                    busy={busy}
                    fixedServiceType={defaultServiceType}
                    onChange={handleChange}
                    onSubmit={handleSubmit}
                />


                <div className="space-y-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-4">

                    <div className="flex items-start gap-2">

                        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />

                        <div className="space-y-1">

                            <p className="text-sm font-medium">
                                Review configuration
                            </p>

                            <p className="text-xs text-muted-foreground">
                                Creating a service or changing its plan,
                                cloud or disk configuration may result in
                                additional provider charges or service
                                interruptions.
                            </p>

                        </div>

                    </div>


                    <label className="flex items-start gap-2 text-sm">

                        <input
                            type="checkbox"
                            checked={confirmed}
                            disabled={busy}
                            className="mt-1 size-4 accent-primary"
                            onChange={(event) =>
                                setConfirmed(event.target.checked)
                            }
                        />

                        <span>
                            I have reviewed the configuration
                            and understand the potential impact.
                        </span>

                    </label>

                </div>

            </div>

        </AppModal>
    );
}