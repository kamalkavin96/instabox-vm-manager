import { useEffect } from "react";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    useAivenCredential,
} from "../hooks/useAivenCredential";

import {
    useGetAivenCredentialsQuery,
} from "../credentials/services/aivenCredentialApi";

import {
    isCredentialUsable,
} from "../credentials/components/CredentialStatusBadge";


interface AivenCredentialSelectorProps {
    className?: string;
}


export function AivenCredentialSelector({
    className,
}: AivenCredentialSelectorProps) {

    const {
        credentialId,
        selectCredential,
        clearCredential,
    } = useAivenCredential();

    const {
        currentData: credentials,
        isLoading,
        isError,
        isSuccess,
    } = useGetAivenCredentialsQuery();


    useEffect(() => {

        if (
            !isSuccess ||
            isError ||
            !credentials ||
            credentialId === null
        ) {
            return;
        }

        const selected = credentials.find(
            (credential) =>
                credential.id === credentialId,
        );

        if (
            !selected ||
            !isCredentialUsable(selected)
        ) {

            clearCredential();

        }

    }, [
        credentials,
        credentialId,
        isSuccess,
        isError,
        clearCredential,
    ]);


    return (
        <Select
            value={
                credentialId === null
                    ? "none"
                    : String(credentialId)
            }
            disabled={isLoading || isError}
            onValueChange={(value) => {

                if (value === "none") {

                    clearCredential();

                } else {

                    selectCredential(value);

                }

            }}
        >
            <SelectTrigger
                aria-label="Select Aiven credential"
                className={className ?? "w-56"}
            >
                <SelectValue
                    placeholder="Select credential"
                />
            </SelectTrigger>

            <SelectContent>
                <SelectItem value="none">
                    No credential selected
                </SelectItem>

                {(credentials ?? []).map(
                    (credential) => (
                        <SelectItem
                            key={credential.id}
                            value={String(credential.id)}
                            disabled={
                                !isCredentialUsable(credential)
                            }
                        >
                            {credential.name}
                        </SelectItem>
                    ),
                )}
            </SelectContent>
        </Select>
    );

}