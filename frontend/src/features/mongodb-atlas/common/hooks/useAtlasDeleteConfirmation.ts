import {
    useRef,
    useState,
} from "react";

import {
    ATLAS_DELETE_CONFIRMATION,
} from "../utils/atlasDelete.utils";

export function useAtlasDeleteConfirmation() {

    const submittingRef = useRef(false);

    const [confirmation, setConfirmation] =
        useState("");

    const [isSubmitting, setIsSubmitting] =
        useState(false);

    const [submissionError, setSubmissionError] =
        useState<string | null>(null);

    const isConfirmed =
        confirmation === ATLAS_DELETE_CONFIRMATION;

    const submit = async (
        onConfirm: () => void | Promise<void>,
    ) => {

        if (
            !isConfirmed
            || submittingRef.current
        ) {
            return;
        }

        submittingRef.current = true;

        setIsSubmitting(true);

        setSubmissionError(null);

        try {

            await onConfirm();

        } catch {

            setSubmissionError(
                "Unable to remove the resource. Refresh and verify its current state before retrying.",
            );

        } finally {

            submittingRef.current = false;

            setIsSubmitting(false);

        }
    };

    return {

        confirmation,

        setConfirmation,

        isConfirmed,

        isSubmitting,

        submissionError,

        submit,

        isLocked: () => submittingRef.current,

    };
}
