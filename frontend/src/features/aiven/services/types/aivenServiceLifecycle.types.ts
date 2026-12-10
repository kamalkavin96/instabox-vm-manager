export type AivenServiceLifecycleOperation =
    | "power-on"
    | "power-off"
    | "delete";


export interface AivenServiceLifecycleConfig {

    title: string;

    description: string;

    confirmLabel: string;

    successMessage: string;

    destructive: boolean;

    requiresTypedConfirmation: boolean;
}


export const AIVEN_SERVICE_LIFECYCLE_CONFIG:
    Record<
        AivenServiceLifecycleOperation,
        AivenServiceLifecycleConfig
    > = {

        "power-on": {

            title: "Power On Service",

            description:
                "Start this service. Provider charges may apply.",

            confirmLabel: "Power On",

            successMessage:
                "Power-on request completed",

            destructive: false,

            requiresTypedConfirmation: false,

        },

        "power-off": {

            title: "Power Off Service",

            description:
                "Powering off this service will interrupt connected applications. Review the provider's data retention policy before proceeding.",

            confirmLabel: "Power Off",

            successMessage:
                "Power-off request completed",

            destructive: true,

            requiresTypedConfirmation: true,

        },

        delete: {

            title: "Delete Service",

            description:
                "Permanently delete this service. This operation may permanently remove service data and cannot be undone.",

            confirmLabel: "Delete Service",

            successMessage:
                "Service deleted successfully",

            destructive: true,

            requiresTypedConfirmation: true,

        },

    };