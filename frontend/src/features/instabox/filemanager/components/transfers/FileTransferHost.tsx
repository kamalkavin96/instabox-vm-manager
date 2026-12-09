import type { ReactNode } from "react";

import FileTransferPanel from "./FileTransferPanel";

interface FileTransferHostProps {
    children: ReactNode;
}

export default function FileTransferHost({
    children,
}: FileTransferHostProps) {

    return (
        <>
            {children}

            <FileTransferPanel />
        </>
    );
}