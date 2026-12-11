export function formatServiceDate(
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


export function formatMemory(
    value?: number | null,
): string {

    if (value === null || value === undefined) {
        return "—";
    }

    if (value < 1024) {
        return `${value} MB`;
    }

    return `${Number((value / 1024).toFixed(2))} GB`;
}


export function formatBoolean(
    value?: boolean | null,
): string {

    if (value === null || value === undefined) {
        return "Unknown";
    }

    return value ? "Enabled" : "Disabled";
}


export function getServiceErrorMessage(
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


export function formatServicePrice(
    usd: number | null,
    usdToInr?: number,
): string {

    if (usd === null || !Number.isFinite(usd)) {
        return "—";
    }

    const usdValue = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
    }).format(usd);

    if (usd === 0) {
        return `${usdValue} / ₹0.00`;
    }

    if (!usdToInr || usdToInr <= 0) {
        return `${usdValue} / INR unavailable`;
    }

    const inrValue = new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
    }).format(usd * usdToInr);

    return `${usdValue} / ≈${inrValue}`;
}