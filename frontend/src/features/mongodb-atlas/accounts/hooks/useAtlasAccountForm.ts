import {
    useState,
    useCallback,
} from "react";

import type {
    AtlasAuthType,
} from "../../common/types/atlas.enums";

import {

    createAtlasAccountFormValues,

    validateAtlasAccountForm,

    hasAtlasAccountFormErrors,

    buildAtlasCreateAccountRequest,

} from "../utils/atlasAccountValidation.utils";

import type {

    AtlasAccountFormValues,

    AtlasAccountFormErrors,

} from "../utils/atlasAccountValidation.utils";


export function useAtlasAccountForm() {

    // ==============================================
    // STATE
    // ==============================================

    const [values, setValues] =
        useState<AtlasAccountFormValues>(
            createAtlasAccountFormValues,
        );

    const [errors, setErrors] =
        useState<AtlasAccountFormErrors>({});


    // ==============================================
    // UPDATE FIELD
    // ==============================================

    const setField = useCallback(

        <K extends keyof AtlasAccountFormValues>(

            field: K,

            value: AtlasAccountFormValues[K],

        ) => {

            setValues(previous => ({

                ...previous,

                [field]: value,

            }));

            setErrors(previous => {

                const next = { ...previous };

                delete next[field];

                return next;

            });

        },

        [],

    );


    // ==============================================
    // CHANGE AUTHENTICATION TYPE
    // ==============================================

    const setAuthType = useCallback(

        (authType: AtlasAuthType) => {

            setValues(previous => ({

                ...previous,

                authType,

                publicKey: "",

                privateKey: "",

                clientId: "",

                clientSecret: "",

            }));

            setErrors(previous => ({

                accountName: previous.accountName,

                description: previous.description,

            }));

        },

        [],

    );


    // ==============================================
    // VALIDATE
    // ==============================================

    const validate = useCallback(() => {

        const validationErrors =
            validateAtlasAccountForm(values);

        setErrors(validationErrors);

        return !hasAtlasAccountFormErrors(
            validationErrors,
        );

    }, [values]);


    // ==============================================
    // BUILD REQUEST
    // ==============================================

    const buildRequest = useCallback(() => {

        return buildAtlasCreateAccountRequest(values);

    }, [values]);


    // ==============================================
    // CLEAR SENSITIVE CREDENTIALS
    // ==============================================

    const clearCredentials = useCallback(() => {

        setValues(previous => ({

            ...previous,

            publicKey: "",

            privateKey: "",

            clientId: "",

            clientSecret: "",

        }));

    }, []);


    // ==============================================
    // RESET FORM
    // ==============================================

    const reset = useCallback(() => {

        setValues(createAtlasAccountFormValues());

        setErrors({});

    }, []);


    // ==============================================
    // APPLY BACKEND VALIDATION ERRORS
    // ==============================================

    const applyFieldErrors = useCallback(

        (fieldErrors: Record<string, string>) => {

            const next: AtlasAccountFormErrors = {};

            const supportedFields:
                Array<keyof AtlasAccountFormValues> = [

                    "accountName",

                    "description",

                    "authType",

                    "publicKey",

                    "privateKey",

                    "clientId",

                    "clientSecret",

                ];

            for (const field of supportedFields) {

                const message = fieldErrors[field];

                if (typeof message === "string") {

                    next[field] = message;

                }

            }

            setErrors(next);

        },

        [],

    );


    // ==============================================
    // RETURN
    // ==============================================

    return {

        values,

        errors,

        setField,

        setAuthType,

        validate,

        buildRequest,

        clearCredentials,

        applyFieldErrors,

        reset,

    };

}