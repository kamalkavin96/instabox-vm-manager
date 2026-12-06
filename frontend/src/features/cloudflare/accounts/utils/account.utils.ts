import { toast } from "sonner";

export const formatDate = (
    value: string | null | undefined
): string => {
    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Invalid date";
    }

    return new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(date);
};

export const formatRelativeTime = (
    value: string | null | undefined
): string => {
    if (!value) return "Never synchronized";

    const timestamp = new Date(value).getTime();

    if (Number.isNaN(timestamp)) {
        return "Unknown";
    }

    const seconds = Math.floor(
        (Date.now() - timestamp) / 1000
    );

    if (seconds < 0) return formatDate(value);
    if (seconds < 60) return "Just now";

    const minutes = Math.floor(seconds / 60);

    if (minutes < 60) {
        return `${minutes} min ago`;
    }

    const hours = Math.floor(minutes / 60);

    if (hours < 24) {
        return `${hours} hr ago`;
    }

    const days = Math.floor(hours / 24);

    return `${days} day${days === 1 ? "" : "s"} ago`;
};

export const getErrorMessage = (
    error: unknown,
    fallback = "Something went wrong"
): string => {
    if (typeof error !== "object" || error === null) {
        return fallback;
    }

    if ("data" in error) {
        const data = error.data;

        if (typeof data === "object" && data !== null) {
            if (
                "message" in data &&
                typeof data.message === "string"
            ) {
                return data.message;
            }

            if (
                "detail" in data &&
                typeof data.detail === "string"
            ) {
                return data.detail;
            }
        }
    }

    if (
        "message" in error &&
        typeof error.message === "string"
    ) {
        return error.message;
    }

    return fallback;
};

export const copyToClipboard = async (
    value: string,
    label = "Value"
): Promise<void> => {
    try {
        await navigator.clipboard.writeText(value);

        toast.success(`${label} copied`);
    } catch {
        toast.error(`Unable to copy ${label}`);
    }
};

export const formatAccountType = (
    type: string | null | undefined
): string => {
    if (!type) return "Unknown";

    return type
        .replace(/[_-]/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase());
};