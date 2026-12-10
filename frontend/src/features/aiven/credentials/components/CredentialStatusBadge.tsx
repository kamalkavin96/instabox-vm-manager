import {
    AppStatusBadge,
    type AppStatusTone,
} from "@/components/common/AppStatusBadge";

import type {
    AivenCredential,
} from "../types/aivenCredential.types";


interface CredentialStatusBadgeProps {
    credential: AivenCredential;
}


export function isCredentialUsable(
    credential: AivenCredential,
): boolean {

    if (!credential.enabled) {
        return false;
    }

    if (credential.expiresAt !== null) {

        const expiration =
            Date.parse(credential.expiresAt);

        if (
            !Number.isFinite(expiration) ||
            expiration <= Date.now()
        ) {
            return false;
        }

    }

    return ![
        "INVALID",
        "ACCESS_DENIED",
    ].includes(credential.lastValidationStatus);

}


export function CredentialStatusBadge({
    credential,
}: CredentialStatusBadgeProps) {

    let label = "Not Validated";

    let tone: AppStatusTone = "warning";

    if (!credential.enabled) {

        label = "Disabled";
        tone = "neutral";

    } else if (
        credential.expiresAt &&
        Date.parse(credential.expiresAt) <= Date.now()
    ) {

        label = "Expired";
        tone = "error";

    } else {

        switch (credential.lastValidationStatus) {

            case "VALID":
                label = "Valid";
                tone = "success";
                break;

            case "INVALID":
                label = "Invalid";
                tone = "error";
                break;

            case "ACCESS_DENIED":
                label = "Access Denied";
                tone = "error";
                break;

            case "NOT_VALIDATED":
                label = "Not Validated";
                tone = "warning";
                break;

            default:
                label = "Unknown";
                tone = "neutral";

        }

    }

    return (
        <AppStatusBadge
            label={label}
            tone={tone}
        />
    );

}