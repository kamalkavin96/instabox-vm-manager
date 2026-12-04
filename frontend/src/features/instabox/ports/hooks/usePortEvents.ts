import { useEffect, useState } from "react";

import { useAppDispatch } from "@/store/hooks";
import { baseApi } from "@/store/api/baseApi";

export type PortEventStatus =
    | "connecting"
    | "connected"
    | "disconnected";

function isDatabaseUpdate(data: string): boolean {
    const raw = data.trim();

    if (raw === "DB-UPDATE") return true;

    try {
        const parsed = JSON.parse(raw);

        return (
            parsed === "DB-UPDATE" ||
            parsed?.message === "DB-UPDATE" ||
            parsed?.event === "DB-UPDATE"
        );
    } catch {
        return false;
    }
}

export function usePortEvents() {
    const dispatch = useAppDispatch();

    const [status, setStatus] =
        useState<PortEventStatus>("connecting");

    useEffect(() => {
        const eventSource = new EventSource(
            "/api/events/ports/stream"
        );

        let refreshTimer: ReturnType<typeof setTimeout> | undefined;

        const handlePortUpdate = (event: MessageEvent) => {
            if (
                typeof event.data !== "string" ||
                !isDatabaseUpdate(event.data)
            ) {
                return;
            }

            // Coalesce closely spaced database events.
            if (refreshTimer !== undefined) return;

            refreshTimer = setTimeout(() => {
                refreshTimer = undefined;

                dispatch(
                    baseApi.util.invalidateTags([
                        { type: "Port", id: "LIST" },
                    ])
                );
            }, 250);
        };

        eventSource.onopen = () => {
            setStatus("connected");
        };

        eventSource.onerror = () => {
            setStatus("disconnected");
        };

        eventSource.onmessage = handlePortUpdate;

        eventSource.addEventListener(
            "port-updated",
            handlePortUpdate
        );

        return () => {
            clearTimeout(refreshTimer);

            eventSource.removeEventListener(
                "port-updated",
                handlePortUpdate
            );

            eventSource.onmessage = null;
            eventSource.onopen = null;
            eventSource.onerror = null;

            eventSource.close();
        };
    }, [dispatch]);

    return status;
}