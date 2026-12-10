export type AivenLocalId = number;

export type AivenProviderId = string;

export type AivenTimestamp = string;


export interface AivenCredentialArgs {
    credentialId: AivenLocalId;
}


export interface AivenAccountArgs
    extends AivenCredentialArgs {
    accountId: AivenProviderId;
}


export interface AivenOrganizationArgs
    extends AivenCredentialArgs {
    organizationId: AivenProviderId;
}


export interface AivenProjectArgs
    extends AivenOrganizationArgs {
    projectId: AivenProviderId;
}


export interface AivenServiceArgs
    extends AivenCredentialArgs {
    serviceId: AivenLocalId;
}


export interface AivenResourceArgs
    extends AivenServiceArgs {
    resourceName: string;
}


export type AivenJsonPrimitive =
    | string
    | number
    | boolean
    | null;


export type AivenJsonValue =
    | AivenJsonPrimitive
    | AivenJsonObject
    | AivenJsonValue[];


export interface AivenJsonObject {
    [key: string]: AivenJsonValue;
}


export interface AivenSelectOption<
    T extends string | number = string
> {
    label: string;
    value: T;
    description?: string;
    disabled?: boolean;
}


export interface AivenKeyValueItem {
    label: string;
    value: string | number | boolean | null;
    copyable?: boolean;
    sensitive?: boolean;
}


export type AivenDisplayTimeZone =
    | "UTC"
    | "Asia/Kolkata";