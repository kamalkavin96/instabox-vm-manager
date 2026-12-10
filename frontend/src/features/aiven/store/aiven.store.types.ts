import type {
    AivenLocalId,
    AivenDisplayTimeZone,
} from "../types/aiven.common.types";

export type AivenServiceDisplayMode =
    | "table"
    | "grid";

export interface AivenState {

    selectedCredentialId: AivenLocalId | null;

    serviceDisplayMode: AivenServiceDisplayMode;

    displayTimeZone: AivenDisplayTimeZone;

}