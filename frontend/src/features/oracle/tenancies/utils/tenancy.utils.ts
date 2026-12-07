import { toast } from "sonner";

export const ORACLE_REGIONS = [
    { value: "ap-mumbai-1", label: "Mumbai, India" },
    { value: "ap-hyderabad-1", label: "Hyderabad, India" },
    { value: "ap-singapore-1", label: "Singapore" },
    { value: "ap-singapore-2", label: "Singapore West" },
    { value: "ap-tokyo-1", label: "Tokyo, Japan" },
    { value: "ap-osaka-1", label: "Osaka, Japan" },
    { value: "ap-seoul-1", label: "Seoul, South Korea" },
    { value: "ap-sydney-1", label: "Sydney, Australia" },
    { value: "ap-melbourne-1", label: "Melbourne, Australia" },
    { value: "uk-london-1", label: "London, UK" },
    { value: "eu-frankfurt-1", label: "Frankfurt, Germany" },
    { value: "eu-amsterdam-1", label: "Amsterdam" },
    { value: "us-ashburn-1", label: "Ashburn, USA" },
    { value: "us-phoenix-1", label: "Phoenix, USA" },
    { value: "us-sanjose-1", label: "San Jose, USA" },
    { value: "ca-toronto-1", label: "Toronto, Canada" },
];

export function formatDate(
    value?: string | null,
): string {

    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(date);
}

export function getRegionLabel(
    region?: string | null,
): string {

    if (!region) return "—";

    return ORACLE_REGIONS.find(
        (item) => item.value === region,
    )?.label ?? region;
}

export function shortenOcid(
    value: string,
    start = 20,
    end = 8,
): string {

    if (value.length <= start + end) return value;

    return `${value.slice(0, start)}...${value.slice(-end)}`;
}

export async function copyToClipboard(
    value: string,
    label = "Value",
): Promise<void> {

    try {
        await navigator.clipboard.writeText(value);
        toast.success(`${label} copied`);
    } catch {
        toast.error("Unable to copy to clipboard");
    }
}

export function getErrorMessage(
    error: unknown,
    fallback = "Something went wrong",
): string {

    if (error instanceof Error) {
        return error.message;
    }

    if (typeof error === "object" && error !== null) {

        const value = error as {
            data?: { message?: string; error?: string };
            message?: string;
            error?: string;
        };

        return (
            value.data?.message ||
            value.data?.error ||
            value.message ||
            value.error ||
            fallback
        );
    }

    return fallback;
}

export function getTenancyRoute(
    tenancyId: string,
): string {

    return `/oracle/tenancies/${encodeURIComponent(tenancyId)}`;
}