import type {
    ReactNode,
} from "react";

import AtlasSyncResultDialog
    from "./AtlasSyncResultDialog";

import {
    useAtlasSyncResult,
} from "../hooks/useAtlasSyncResult";

interface Props {

    children: ReactNode;
}

export default function AtlasSyncProvider({
    children,
}: Props) {

    const state = useAtlasSyncResult();

    return (
        <>

            {children}

            <AtlasSyncResultDialog
                open={state.open}
                operation={state.operation}
                report={state.report}
                pendingResults={state.pendingResults}
                onClose={state.closeResult}
            />

        </>
    );
}
