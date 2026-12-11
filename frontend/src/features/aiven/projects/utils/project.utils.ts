export function formatProjectDate(
    value?: string | null,
): string {

    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Kolkata",
    }).format(date);
}


export function getProjectErrorMessage(
    error: unknown,
): string {

    if (error instanceof Error) {
        return error.message;
    }

    if (typeof error === "object" && error !== null) {

        const response = error as {
            status?: string | number;
            error?: string;
            data?: {
                message?: string;
            };
        };

        if (typeof response.data?.message === "string") {
            return response.data.message;
        }

        if (response.status === "FETCH_ERROR") {
            return "Unable to connect to the backend";
        }

        if (typeof response.error === "string") {
            return response.error;
        }

        if (response.status) {
            return `Request failed (${response.status})`;
        }
    }

    return "Something went wrong. Please try again.";
}


export function hasProjectMetadata(
    value: unknown,
): boolean {

    if (Array.isArray(value)) {
        return value.length > 0;
    }

    if (typeof value === "object" && value !== null) {
        return Object.keys(value).length > 0;
    }

    if (typeof value === "string") {
        return value.trim().length > 0;
    }

    return value !== null && value !== undefined;
}