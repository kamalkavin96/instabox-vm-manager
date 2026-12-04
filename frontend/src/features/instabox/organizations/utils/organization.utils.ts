const ORGANIZATION_ACCENTS = [

    `
        bg-blue-50 text-blue-600 border-blue-200
        dark:bg-blue-950/50 dark:text-blue-400
        dark:border-blue-900
    `,

    `
        bg-emerald-50 text-emerald-600 border-emerald-200
        dark:bg-emerald-950/50 dark:text-emerald-400
        dark:border-emerald-900
    `,

    `
        bg-violet-50 text-violet-600 border-violet-200
        dark:bg-violet-950/50 dark:text-violet-400
        dark:border-violet-900
    `,

    `
        bg-cyan-50 text-cyan-600 border-cyan-200
        dark:bg-cyan-950/50 dark:text-cyan-400
        dark:border-cyan-900
    `,

    `
        bg-orange-50 text-orange-600 border-orange-200
        dark:bg-orange-950/50 dark:text-orange-400
        dark:border-orange-900
    `,

    `
        bg-pink-50 text-pink-600 border-pink-200
        dark:bg-pink-950/50 dark:text-pink-400
        dark:border-pink-900
    `,

] as const;

export function getOrganizationAccent(id: number): string {

    return ORGANIZATION_ACCENTS[
        Math.abs(id) % ORGANIZATION_ACCENTS.length
    ] ?? ORGANIZATION_ACCENTS[0];

}

export function formatOrganizationDate(
    value?: string | null
): string {

    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "-";
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });

}

export function getOrganizationError(
    error: unknown,
    fallback = "Something went wrong."
): string {

    if (
        typeof error === "object" &&
        error !== null &&
        "data" in error
    ) {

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

    return fallback;

}