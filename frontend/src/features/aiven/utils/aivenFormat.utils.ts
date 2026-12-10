import type {
    AivenDisplayTimeZone,
} from "../types/aiven.common.types";


// Common fallback display value

export const AIVEN_EMPTY_VALUE = "—";


// Supported date inputs

type DateInput =
    | string
    | number
    | Date
    | null
    | undefined;


// Convert input into a valid Date

function parseDate(
    value: DateInput
): Date | null {

    if (
        value === null
        || value === undefined
        || value === ""
    ) {

        return null;

    }

    const date = value instanceof Date

        ? value

        : new Date(value);

    return Number.isNaN(date.getTime())

        ? null

        : date;

}


// Validate a numeric input

function isValidNumber(
    value: unknown
): value is number {

    return typeof value === "number"
        && Number.isFinite(value);

}


// Normalize decimal precision

function normalizeDecimals(
    decimals: number
): number {

    if (!Number.isFinite(decimals)) {

        return 2;

    }

    return Math.min(
        6,
        Math.max(0, Math.trunc(decimals))
    );

}


// Format date and time

export function formatAivenDateTime(

    value: DateInput,

    timeZone: AivenDisplayTimeZone = "Asia/Kolkata",

): string {

    const date = parseDate(value);

    if (!date) {

        return AIVEN_EMPTY_VALUE;

    }

    return new Intl.DateTimeFormat("en-IN", {

        timeZone,

        day: "2-digit",

        month: "short",

        year: "numeric",

        hour: "2-digit",

        minute: "2-digit",

        second: "2-digit",

        hour12: false,

        timeZoneName: "short",

    }).format(date);

}


// Format date only

export function formatAivenDate(

    value: DateInput,

    timeZone: AivenDisplayTimeZone = "Asia/Kolkata",

): string {

    const date = parseDate(value);

    if (!date) {

        return AIVEN_EMPTY_VALUE;

    }

    return new Intl.DateTimeFormat("en-IN", {

        timeZone,

        day: "2-digit",

        month: "short",

        year: "numeric",

    }).format(date);

}


// Format time only

export function formatAivenTime(

    value: DateInput,

    timeZone: AivenDisplayTimeZone = "Asia/Kolkata",

): string {

    const date = parseDate(value);

    if (!date) {

        return AIVEN_EMPTY_VALUE;

    }

    return new Intl.DateTimeFormat("en-IN", {

        timeZone,

        hour: "2-digit",

        minute: "2-digit",

        second: "2-digit",

        hour12: false,

        timeZoneName: "short",

    }).format(date);

}


// Format a numeric value

export function formatAivenNumber(

    value: number | null | undefined,

    decimals: number = 0,

): string {

    if (!isValidNumber(value)) {

        return AIVEN_EMPTY_VALUE;

    }

    return new Intl.NumberFormat("en-IN", {

        maximumFractionDigits:
            normalizeDecimals(decimals),

    }).format(value);

}


// Format a percentage in the 0-100 scale

export function formatAivenPercentage(

    value: number | null | undefined,

    decimals: number = 2,

): string {

    if (!isValidNumber(value)) {

        return AIVEN_EMPTY_VALUE;

    }

    return `${formatAivenNumber(value, decimals)}%`;

}


// Format a ratio as a percentage

export function formatAivenRatio(

    value: number | null | undefined,

    decimals: number = 2,

): string {

    if (!isValidNumber(value)) {

        return AIVEN_EMPTY_VALUE;

    }

    return formatAivenPercentage(

        value * 100,

        decimals,

    );

}


// Binary storage units

const BYTE_UNITS = [

    "B",

    "KiB",

    "MiB",

    "GiB",

    "TiB",

    "PiB",

] as const;


// Format bytes into readable binary storage units

export function formatAivenBytes(

    bytes: number | null | undefined,

    decimals: number = 2,

): string {

    if (!isValidNumber(bytes) || bytes < 0) {

        return AIVEN_EMPTY_VALUE;

    }

    if (bytes === 0) {

        return "0 B";

    }

    const base = 1024;

    const index = Math.min(

        BYTE_UNITS.length - 1,

        Math.max(

            0,

            Math.floor(
                Math.log(bytes) / Math.log(base)
            ),

        ),

    );

    const value = bytes / Math.pow(base, index);

    return `${formatAivenNumber(value, decimals)} ${BYTE_UNITS[index]}`;

}


// Format duration in milliseconds

export function formatAivenDuration(

    milliseconds: number | null | undefined,

): string {

    if (
        !isValidNumber(milliseconds)
        || milliseconds < 0
    ) {

        return AIVEN_EMPTY_VALUE;

    }

    if (milliseconds < 1000) {

        return `${Math.round(milliseconds)} ms`;

    }

    const totalSeconds =
        Math.floor(milliseconds / 1000);

    const days =
        Math.floor(totalSeconds / 86400);

    const hours =
        Math.floor((totalSeconds % 86400) / 3600);

    const minutes =
        Math.floor((totalSeconds % 3600) / 60);

    const seconds =
        totalSeconds % 60;

    const parts: string[] = [];

    if (days > 0) {

        parts.push(`${days}d`);

    }

    if (hours > 0) {

        parts.push(`${hours}h`);

    }

    if (minutes > 0) {

        parts.push(`${minutes}m`);

    }

    if (seconds > 0 || parts.length === 0) {

        parts.push(`${seconds}s`);

    }

    return parts.join(" ");

}


// Format elapsed time relative to the current time

export function formatAivenRelativeTime(

    value: DateInput,

    now: Date = new Date(),

): string {

    const date = parseDate(value);

    if (!date || Number.isNaN(now.getTime())) {

        return AIVEN_EMPTY_VALUE;

    }

    const difference =
        (date.getTime() - now.getTime()) / 1000;

    const absoluteDifference =
        Math.abs(difference);

    const formatter = new Intl.RelativeTimeFormat(

        "en",

        {
            numeric: "auto",
        },

    );

    if (absoluteDifference < 60) {

        return formatter.format(

            Math.round(difference),

            "second",

        );

    }

    if (absoluteDifference < 3600) {

        return formatter.format(

            Math.round(difference / 60),

            "minute",

        );

    }

    if (absoluteDifference < 86400) {

        return formatter.format(

            Math.round(difference / 3600),

            "hour",

        );

    }

    return formatter.format(

        Math.round(difference / 86400),

        "day",

    );

}


// Format boolean values

export function formatAivenBoolean(

    value: boolean | null | undefined,

    trueLabel: string = "Yes",

    falseLabel: string = "No",

): string {

    if (typeof value !== "boolean") {

        return AIVEN_EMPTY_VALUE;

    }

    return value
        ? trueLabel
        : falseLabel;

}


// Format technical status labels

export function formatAivenStatus(

    value: string | null | undefined,

): string {

    if (!value?.trim()) {

        return AIVEN_EMPTY_VALUE;

    }

    return value

        .trim()

        .replace(/[_-]+/g, " ")

        .toLowerCase()

        .replace(/\b\w/g, (character) =>

            character.toUpperCase()

        );

}


// Truncate long resource identifiers

export function truncateAivenIdentifier(

    value: string | null | undefined,

    visibleCharacters: number = 8,

): string {

    if (!value?.trim()) {

        return AIVEN_EMPTY_VALUE;

    }

    const size = Number.isFinite(visibleCharacters)

        ? Math.max(1, Math.trunc(visibleCharacters))

        : 8;

    if (value.length <= size * 2 + 3) {

        return value;

    }

    return `${value.slice(0, size)}...${value.slice(-size)}`;

}


// Format ordinary, non-sensitive display values

export function formatAivenValue(

    value: string | number | boolean | null | undefined,

): string {

    if (
        value === null
        || value === undefined
        || value === ""
    ) {

        return AIVEN_EMPTY_VALUE;

    }

    if (typeof value === "boolean") {

        return formatAivenBoolean(value);

    }

    if (typeof value === "number") {

        return formatAivenNumber(value, 2);

    }

    return value;

}