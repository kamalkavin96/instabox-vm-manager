import type { RootState } from "@/store/store";


export const selectAivenState = (
    state: RootState
) => state.aiven;


export const selectAivenCredentialId = (
    state: RootState
) => state.aiven.selectedCredentialId;


export const selectHasAivenCredential = (
    state: RootState
) => state.aiven.selectedCredentialId !== null;


export const selectAivenServiceDisplayMode = (
    state: RootState
) => state.aiven.serviceDisplayMode;


export const selectAivenDisplayTimeZone = (
    state: RootState
) => state.aiven.displayTimeZone;