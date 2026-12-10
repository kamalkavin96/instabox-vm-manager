import type {
    AivenLocalId,
} from "../types/aiven.common.types";


export function isValidAivenId(
    value: unknown,
): value is AivenLocalId {

    return (
        typeof value === "number" &&
        Number.isSafeInteger(value) &&
        value > 0
    );

}


export function parseAivenId(
    value: unknown,
): AivenLocalId | null {

    if (isValidAivenId(value)) {
        return value;
    }

    if (
        typeof value !== "string" ||
        !/^[1-9]\d*$/.test(value)
    ) {
        return null;
    }

    const id = Number(value);

    return isValidAivenId(id)
        ? id
        : null;

}


export function isNonEmptyAivenString(
    value: unknown,
): value is string {

    return (
        typeof value === "string" &&
        value.trim().length > 0
    );

}


export function parseAivenResourceName(
    value: unknown,
): string | null {

    if (!isNonEmptyAivenString(value)) {
        return null;
    }

    return value;

}


export function isValidAivenPort(
    value: unknown,
): value is number {

    return (
        typeof value === "number" &&
        Number.isInteger(value) &&
        value >= 1 &&
        value <= 65535
    );

}


export function isValidAivenTab<T extends string>(

    value: unknown,

    allowedTabs: readonly T[],

): value is T {

    return (
        typeof value === "string" &&
        allowedTabs.some((tab) => tab === value)
    );

}


export function resolveAivenTab<T extends string>(

    value: unknown,

    allowedTabs: readonly T[],

    defaultTab: T,

): T {

    return isValidAivenTab(value, allowedTabs)
        ? value
        : defaultTab;

}