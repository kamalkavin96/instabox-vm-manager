import { useState } from "react";

import {
    createConnectionFormValues,
    validateConnectionForm,
    destinationChanged,
} from "../utils/atlasConnectionValidation.utils";

import type {
    ConnectionFormValues,
    ConnectionFormErrors,
} from "../utils/atlasConnectionValidation.utils";

import type {
    AtlasConnectionResponse,
} from "../types/atlasConnection.types";

export function useAtlasConnectionForm(
    existing?: AtlasConnectionResponse,
    hasDiscoveredSrv = false,
) {

    const [values, setValues] =
        useState<ConnectionFormValues>(
            () => createConnectionFormValues(existing),
        );

    const [errors, setErrors] =
        useState<ConnectionFormErrors>({});

    function setField<K extends keyof ConnectionFormValues>(
        field: K,
        value: ConnectionFormValues[K],
    ) {

        setValues(previous => {

            const next = {
                ...previous,
                [field]: value,
            };

            if (field === "connectionType") {

                next.connectionString = "";
                next.host = "";
                next.password = "";
                next.port = "27017";

                if (
                    value === "HOST_PORT"
                    && next.authType === "URI_EMBEDDED"
                ) {
                    next.authType = "USERNAME_PASSWORD";
                }
            }

            if (field === "authType") {

                next.password = "";
                next.connectionString = "";

                if (value !== "USERNAME_PASSWORD") {

                    next.username = "";
                    next.authDatabase = "";

                }
            }

            return next;
        });

        setErrors(previous => {

            const next = { ...previous };

            delete next[field];

            return next;
        });
    }

    const validate = () => {

        const nextErrors = validateConnectionForm(
            values,
            existing,
            hasDiscoveredSrv,
        );

        setErrors(nextErrors);

        return Object.keys(nextErrors).length === 0;
    };

    const clearSecrets = () => {

        setValues(previous => ({
            ...previous,
            password: "",
            connectionString: "",
        }));

    };

    return {
        values,
        errors,
        setField,
        validate,
        clearSecrets,
        requiresNewCredentials:
            destinationChanged(values, existing),
    };
}

export type AtlasConnectionFormState =
    ReturnType<typeof useAtlasConnectionForm>;
