import {
    createSlice,
    type PayloadAction,
} from "@reduxjs/toolkit";

import type {
    AivenLocalId,
    AivenDisplayTimeZone,
} from "../types/aiven.common.types";

import type {
    AivenState,
    AivenServiceDisplayMode,
} from "./aiven.store.types";


const initialState: AivenState = {

    selectedCredentialId: null,

    serviceDisplayMode: "table",

    displayTimeZone: "Asia/Kolkata",

};


const aivenSlice = createSlice({

    name: "aiven",

    initialState,

    reducers: {

        setSelectedCredentialId(
            state,
            action: PayloadAction<AivenLocalId | null>,
        ) {

            const credentialId = action.payload;

            if (
                credentialId !== null &&
                (
                    !Number.isSafeInteger(credentialId) ||
                    credentialId <= 0
                )
            ) {
                return;
            }

            state.selectedCredentialId = credentialId;

        },

        clearSelectedCredential(state) {

            state.selectedCredentialId = null;

        },

        setServiceDisplayMode(
            state,
            action: PayloadAction<AivenServiceDisplayMode>,
        ) {

            state.serviceDisplayMode = action.payload;

        },

        setDisplayTimeZone(
            state,
            action: PayloadAction<AivenDisplayTimeZone>,
        ) {

            state.displayTimeZone = action.payload;

        },

        resetAivenPreferences(state) {

            state.serviceDisplayMode =
                initialState.serviceDisplayMode;

            state.displayTimeZone =
                initialState.displayTimeZone;

        },

        resetAivenState() {

            return { ...initialState };

        },

    },

});


export const {

    setSelectedCredentialId,

    clearSelectedCredential,

    setServiceDisplayMode,

    setDisplayTimeZone,

    resetAivenPreferences,

    resetAivenState,

} = aivenSlice.actions;


export default aivenSlice.reducer;