import type {
    CloudflareWorker,
    WorkerIdentifier,
} from "../types/worker.types";

export {
    formatDate,
    formatRelativeTime,
    copyToClipboard,
    getErrorMessage,
} from "../../accounts/utils/account.utils";

export const getWorkerIdentifier = (
    worker: CloudflareWorker
): WorkerIdentifier => ({
    accountId: worker.accountId,
    workerId: worker.workerId,
});

export const getWorkerRoute = ({
    accountId,
    workerId,
}: WorkerIdentifier): string =>
    `/cloudflare/workers/${encodeURIComponent(accountId)}/${encodeURIComponent(workerId)}`;

export const parseTags = (value: string): string[] =>
    Array.from(
        new Set(
            value
                .split(",")
                .map((tag) => tag.trim())
                .filter(Boolean)
        )
    );

export const todayUtc = (): string =>
    new Date().toISOString().slice(0, 10);

export const DEFAULT_WORKER_SOURCE = `export default {
    async fetch(request, env, ctx) {
        return new Response("Hello from Cloud Manager!", {
            headers: {
                "Content-Type": "text/plain"
            }
        });
    }
};`;

export function extractArray<T>(
    value: unknown,
    ...keys: string[]
): T[] {
    if (Array.isArray(value)) {
        return value as T[];
    }

    if (value && typeof value === "object") {
        const object = value as Record<string, unknown>;

        for (const key of keys) {
            if (Array.isArray(object[key])) {
                return object[key] as T[];
            }
        }
    }

    return [];
}

export const isMultipartSource = (
    contentType: string
): boolean =>
    contentType.toLowerCase().includes("multipart/");