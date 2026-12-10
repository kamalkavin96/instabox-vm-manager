import { useCallback } from "react";

import {
    useAppDispatch,
    useAppSelector,
} from "@/store/hooks";

import {
    selectAivenCredentialId,
} from "../store/aiven.selectors";

import {
    setSelectedCredentialId,
    clearSelectedCredential,
} from "../store/aivenSlice";

import {
    parseAivenId,
} from "../utils/aivenValidation.utils";


export function useAivenCredential() {

    const dispatch = useAppDispatch();

    const credentialId = useAppSelector(
        selectAivenCredentialId
    );


    const selectCredential = useCallback(

        (value: string | number): boolean => {

            const id = parseAivenId(value);

            if (id === null) {
                return false;
            }

            dispatch(
                setSelectedCredentialId(id)
            );

            return true;

        },

        [dispatch],

    );


    const clearCredential = useCallback(

        () => {

            dispatch(
                clearSelectedCredential()
            );

        },

        [dispatch],

    );


    return {

        credentialId,

        hasCredential: credentialId !== null,

        selectCredential,

        clearCredential,

    };

}