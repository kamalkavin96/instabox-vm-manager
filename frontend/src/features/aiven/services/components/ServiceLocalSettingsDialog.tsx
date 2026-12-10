import {
    useId,
    useRef,
    useState,
    type FormEvent,
} from "react";

import {
    Settings,
    Loader2,
} from "lucide-react";

import { toast } from "sonner";

import AppModal from "@/components/common/AppModal";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
    useUpdateAivenServiceLocalSettingsMutation,
} from "../services/aivenServiceApi";

import {
    getAivenErrorMessage,
} from "../../utils/aivenError.utils";

import type {
    AivenService,
    AivenServiceLocalSettingsRequest,
} from "../types/aivenService.types";


interface ServiceLocalSettingsDialogProps {

    open: boolean;

    service: AivenService;

    onClose: () => void;
}


export function ServiceLocalSettingsDialog(
    props: ServiceLocalSettingsDialogProps,
) {

    if (!props.open) return null;

    return (
        <ServiceLocalSettingsContent
            key={props.service.id}
            {...props}
        />
    );
}


function ServiceLocalSettingsContent({
    open,
    service,
    onClose,
}: ServiceLocalSettingsDialogProps) {

    const formId = useId();

    const submitting = useRef(false);


    const [description, setDescription] =
        useState(service.description ?? "");

    const [enabled, setEnabled] =
        useState(service.enabled);


    const [
        updateSettings,
        { isLoading },
    ] = useUpdateAivenServiceLocalSettingsMutation();


    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {

        event.preventDefault();

        if (submitting.current) return;


        const request:
            AivenServiceLocalSettingsRequest = {};


        const normalizedDescription =
            description.trim();


        if (normalizedDescription.length > 1000) {

            toast.error(
                "Description cannot exceed 1000 characters.",
            );

            return;
        }


        if (
            normalizedDescription !==
            (service.description ?? "")
        ) {

            request.description =
                normalizedDescription;

        }


        if (enabled !== service.enabled) {

            request.enabled = enabled;

        }


        if (!Object.keys(request).length) {

            toast.info("No changes to save.");

            return;
        }


        submitting.current = true;

        try {

            await updateSettings({

                organizationId:
                    service.organizationId,

                projectId:
                    service.projectId,

                serviceName:
                    service.serviceName,

                request,

            }).unwrap();


            toast.success(
                "Local service settings updated",
            );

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
            title="Local Service Settings"
            description={service.serviceName}
            icon={<Settings className="size-5" />}
            busy={isLoading}
            width={560}
            height={460}
            footer={

                <div className="flex justify-end gap-2">

                    <Button
                        variant="outline"
                        disabled={isLoading}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        type="submit"
                        form={formId}
                        disabled={isLoading}
                    >

                        {isLoading && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        Save Settings

                    </Button>

                </div>

            }
        >

            <form
                id={formId}
                onSubmit={handleSubmit}
            >

                <fieldset
                    disabled={isLoading}
                    className="space-y-5"
                >

                    <div className="rounded-md border bg-muted/30 p-3 text-sm text-muted-foreground">

                        These settings apply only to Infrastructure
                        Manager. They do not power on, power off or
                        modify the actual Aiven service.

                    </div>


                    <div className="space-y-2">

                        <Label htmlFor={`${formId}-description`}>
                            Description
                        </Label>

                        <Textarea
                            id={`${formId}-description`}
                            value={description}
                            maxLength={1000}
                            rows={5}
                            placeholder="Enter service description..."
                            onChange={(event) =>
                                setDescription(
                                    event.target.value,
                                )
                            }
                        />

                        <p className="text-right text-xs text-muted-foreground">

                            {description.length}/1000

                        </p>

                    </div>


                    <label className="flex items-start gap-3 rounded-lg border p-4">

                        <input
                            type="checkbox"
                            checked={enabled}
                            className="mt-1 size-4 accent-primary"
                            onChange={(event) =>
                                setEnabled(
                                    event.target.checked,
                                )
                            }
                        />

                        <div className="space-y-1">

                            <p className="text-sm font-medium">
                                Enable Service
                            </p>

                            <p className="text-xs text-muted-foreground">
                                Enable this service record within
                                Infrastructure Manager.
                            </p>

                        </div>

                    </label>

                </fieldset>

            </form>

        </AppModal>
    );
}