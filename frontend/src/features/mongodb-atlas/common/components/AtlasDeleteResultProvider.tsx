import {
    useEffect,
    useState,
} from "react";

import type {
    ReactNode,
} from "react";

import AtlasDeleteResult
    from "./AtlasDeleteResult";

import {
    subscribeAtlasDeleteResults,
} from "../utils/atlasDelete.utils";

import type {
    AtlasDeleteResultEntry,
} from "../types/atlasDelete.types";

interface Props {

    children: ReactNode;
}

export default function AtlasDeleteResultProvider({
    children,
}: Props) {

    const [entries, setEntries] =
        useState<AtlasDeleteResultEntry[]>([]);

    useEffect(() => {

        return subscribeAtlasDeleteResults(entry => {

            setEntries(previous => {

                if (
                    previous.some(
                        item => item.id === entry.id,
                    )
                ) {
                    return previous;
                }

                return [...previous, entry];

            });

        });

    }, []);

    const activeEntry = entries[0];

    return (
        <>

            {children}

            {activeEntry && (

                <AtlasDeleteResult
                    key={activeEntry.id}
                    entry={activeEntry}
                    pendingResults={entries.length - 1}
                    onClose={() => {

                        setEntries(previous =>
                            previous.slice(1),
                        );

                    }}
                />

            )}

        </>
    );
}
