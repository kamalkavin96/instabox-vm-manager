// ==================================================
// DATE AND TIME FORMATTER
// ==================================================

const dateTimeFormatter = new Intl.DateTimeFormat(

    "en-IN",

    {
        year: "numeric",

        month: "short",

        day: "2-digit",

        hour: "2-digit",

        minute: "2-digit",

        second: "2-digit",

        hour12: true,

        timeZone: "Asia/Kolkata",
    },

);


// ==================================================
// NUMBER FORMATTER
// ==================================================

const numberFormatter = new Intl.NumberFormat(

    "en-IN",

    {
        maximumFractionDigits: 2,
    },

);


// ==================================================
// FORMAT TIMESTAMP
// ==================================================

export function formatAtlasDateTime(

    value?: string | null,

): string {

    if (!value) {
        return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return `${dateTimeFormatter.format(date)} IST`;
}


// ==================================================
// FORMAT NUMBER
// ==================================================

export function formatAtlasNumber(

    value?: number | null,

): string {

    if (
        value == null
        || !Number.isFinite(value)
    ) {

        return "—";
    }

    return numberFormatter.format(value);
}


// ==================================================
// FORMAT STORAGE
// ==================================================

export function formatAtlasStorage(

    sizeGb?: number | null,

): string {

    if (
        sizeGb == null
        || !Number.isFinite(sizeGb)
        || sizeGb < 0
    ) {

        return "—";
    }

    if (sizeGb >= 1000) {

        return `${formatAtlasNumber(sizeGb / 1000)} TB`;
    }

    return `${formatAtlasNumber(sizeGb)} GB`;
}


// ==================================================
// FORMAT LATENCY
// ==================================================

export function formatAtlasLatency(

    milliseconds?: number | null,

): string {

    if (
        milliseconds == null
        || !Number.isFinite(milliseconds)
        || milliseconds < 0
    ) {

        return "—";
    }

    if (milliseconds < 1000) {

        return `${formatAtlasNumber(milliseconds)} ms`;
    }

    return `${formatAtlasNumber(milliseconds / 1000)} s`;
}


// ==================================================
// FORMAT DURATION
// ==================================================

export function formatAtlasDuration(

    milliseconds?: number | null,

): string {

    if (
        milliseconds == null
        || !Number.isFinite(milliseconds)
        || milliseconds < 0
    ) {

        return "—";
    }

    if (milliseconds < 1000) {

        return `${Math.round(milliseconds)} ms`;
    }

    const totalSeconds =
        Math.floor(milliseconds / 1000);

    const hours =
        Math.floor(totalSeconds / 3600);

    const minutes =
        Math.floor((totalSeconds % 3600) / 60);

    const seconds =
        totalSeconds % 60;


    if (hours > 0) {

        return `${hours}h ${minutes}m ${seconds}s`;
    }

    if (minutes > 0) {

        return `${minutes}m ${seconds}s`;
    }

    return `${formatAtlasNumber(milliseconds / 1000)}s`;
}


// ==================================================
// FORMAT NULLABLE BOOLEAN
// ==================================================

export function formatAtlasBoolean(

    value?: boolean | null,

    trueLabel = "Enabled",

    falseLabel = "Disabled",

): string {

    if (value == null) {
        return "Unknown";
    }

    return value
        ? trueLabel
        : falseLabel;
}


// ==================================================
// FORMAT ENUM VALUE
// ==================================================

export function formatAtlasEnum(

    value?: string | null,

): string {

    if (!value) {
        return "Unknown";
    }

    return value

        .toLowerCase()

        .split(/[_-]+/)

        .filter(Boolean)

        .map(word =>

            word.charAt(0).toUpperCase()
            + word.slice(1)

        )

        .join(" ");
}