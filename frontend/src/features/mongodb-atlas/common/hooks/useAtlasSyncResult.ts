import {
    useEffect,
    useState,
} from "react";

import {
    subscribeAtlasSyncEvents,
} from "../utils/atlasSyncResult.utils";

import type {
    AtlasSyncOperation,
    AtlasSyncReport,
} from "../types/atlasSyncResult.types";

interface SyncEntry {

    id: string;

    operation: AtlasSyncOperation;

    report: AtlasSyncReport | null;
}

export function useAtlasSyncResult() {

    const [entries, setEntries] =
        useState<SyncEntry[]>([]);

    useEffect(() => {

        return subscribeAtlasSyncEvents(event => {

            if (event.type === "START") {

                setEntries(previous => {

                    if (
                        previous.some(
                            entry =>
                                entry.id === event.operation.id,
                        )
                    ) {
                        return previous;
                    }

                    return [

                        ...previous,

                        {
                            id: event.operation.id,
                            operation: event.operation,
                            report: null,
                        },

                    ];
                });

                return;
            }

            setEntries(previous =>

                previous.map(entry =>

                    entry.id === event.operationId

                        ? {
                            ...entry,
                            report: event.report,
                        }

                        : entry,

                ),

            );

        });

    }, []);

    const activeEntry = entries[0] ?? null;

    const closeResult = () => {

        setEntries(previous => {

            const first = previous[0];

            if (!first?.report) {
                return previous;
            }

            return previous.slice(1);

        });
    };

    return {

        operation: activeEntry?.operation ?? null,

        report: activeEntry?.report ?? null,

        open: activeEntry !== null,

        isRunning:
            activeEntry !== null
            && activeEntry.report === null,

        pendingResults: Math.max(
            0,
            entries.length - 1,
        ),

        closeResult,

    };
}
