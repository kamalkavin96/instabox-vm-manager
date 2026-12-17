import type {
    AtlasAuthType,
} from "../../common/types/atlas.enums";

import type {
    AtlasCreateAccountRequest,
} from "../types/atlasAccount.types";


// ==================================================
// FORM VALUES
// ==================================================

export interface AtlasAccountFormValues {

    accountName: string;

    description: string;

    authType: AtlasAuthType;

    publicKey: string;

    privateKey: string;

    clientId: string;

    clientSecret: string;

}


// ==================================================
// VALIDATION ERRORS
// ==================================================

export type AtlasAccountFormErrors = Partial<

    Record<keyof AtlasAccountFormValues, string>

>;


// ==================================================
// DEFAULT VALUES
// ==================================================

export function createAtlasAccountFormValues():
    AtlasAccountFormValues {

    return {

        accountName: "",

        description: "",

        authType: "API_KEY",

        publicKey: "",

        privateKey: "",

        clientId: "",

        clientSecret: "",

    };

}


// ==================================================
// VALIDATION
// ==================================================

export function validateAtlasAccountForm(

    values: AtlasAccountFormValues,

): AtlasAccountFormErrors {

    const errors: AtlasAccountFormErrors = {};


    // Account Name

    if (!values.accountName.trim()) {

        errors.accountName =
            "Account name is required.";

    }


    // API Key Authentication

    if (values.authType === "API_KEY") {

        if (!values.publicKey.trim()) {

            errors.publicKey =
                "Public key is required.";

        }

        if (!values.privateKey.trim()) {

            errors.privateKey =
                "Private key is required.";

        }

    }


    // Service Account Authentication

    if (values.authType === "SERVICE_ACCOUNT") {

        if (!values.clientId.trim()) {

            errors.clientId =
                "Client ID is required.";

        }

        if (!values.clientSecret.trim()) {

            errors.clientSecret =
                "Client secret is required.";

        }

    }

    return errors;

}


// ==================================================
// CHECK VALIDATION ERRORS
// ==================================================

export function hasAtlasAccountFormErrors(

    errors: AtlasAccountFormErrors,

): boolean {

    return Object.keys(errors).length > 0;

}


// ==================================================
// BUILD CREATE ACCOUNT REQUEST
// ==================================================

export function buildAtlasCreateAccountRequest(

    values: AtlasAccountFormValues,

): AtlasCreateAccountRequest {

    const commonFields = {

        accountName: values.accountName.trim(),

        description:
            values.description.trim() || undefined,

    };


    if (values.authType === "API_KEY") {

        return {

            ...commonFields,

            authType: "API_KEY",

            publicKey: values.publicKey.trim(),

            privateKey: values.privateKey.trim(),

        };

    }


    return {

        ...commonFields,

        authType: "SERVICE_ACCOUNT",

        clientId: values.clientId.trim(),

        clientSecret: values.clientSecret.trim(),

    };

}