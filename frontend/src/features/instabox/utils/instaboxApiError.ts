export interface InstaboxApiError {

    code: string;

    message: string;

    requestId?: string;

    retryable?: boolean;

    operationId?: string | null;

    docs_url?: string;

    retryAfterSeconds?: number;
}

export function getInstaboxApiError(
    error: unknown
): InstaboxApiError {

    const fallback: InstaboxApiError = {
        code: "unknown_error",
        message: "Something went wrong. Please try again.",
    };

    if (!error || typeof error !== "object") {
        return fallback;
    }

    if ("data" in error) {

        const data = error.data;

        if (data && typeof data === "object") {

            if (
                "error" in data &&
                data.error &&
                typeof data.error === "object"
            ) {

                const apiError =
                    data.error as Partial<InstaboxApiError>;

                return {
                    ...fallback,
                    ...apiError,
                };
            }

            if (
                "message" in data &&
                typeof data.message === "string"
            ) {

                return {
                    ...fallback,
                    message: data.message,
                };
            }
        }
    }

    if (
        "message" in error &&
        typeof error.message === "string"
    ) {

        return {
            ...fallback,
            message: error.message,
        };
    }

    return fallback;
}

export function formatRetryDuration(
    seconds: number
): string {

    const total = Math.max(0, Math.ceil(seconds));

    const hours = Math.floor(total / 3600);

    const minutes = Math.floor((total % 3600) / 60);

    const remainingSeconds = total % 60;

    return [
        hours > 0 ? `${hours}h` : "",
        minutes > 0 ? `${minutes}m` : "",
        remainingSeconds > 0 ? `${remainingSeconds}s` : "",
    ]
        .filter(Boolean)
        .join(" ") || "0s";
}