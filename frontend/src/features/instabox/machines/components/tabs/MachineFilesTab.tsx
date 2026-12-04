import { FolderOpen } from "lucide-react";

import type { Machine } from "../../types/machine.types";

import MachineConnectionCard from "./MachineConnectionCard";
import { Panel } from "./WorkspaceShared";

interface Props {
    machine: Machine;
}

export default function MachineFilesTab({
    machine,
}: Readonly<Props>) {

    return (
        <div className="space-y-3">

            <MachineConnectionCard
                machineId={machine.machineId}
                kind="sftp"
                guestUser={machine.guestUser}
            />

            <Panel title="File Explorer">

                <div className="
                    flex min-h-64 flex-col items-center
                    justify-center gap-3
                ">
                    <div className="
                        flex size-12 items-center justify-center
                        rounded-lg bg-amber-50 text-amber-600
                        dark:bg-amber-950/50 dark:text-amber-400
                    ">
                        <FolderOpen className="size-6" />
                    </div>

                    <h3 className="text-sm font-semibold">
                        Remote File Explorer
                    </h3>

                    <p className="
                        max-w-sm text-center text-xs
                        text-muted-foreground
                    ">
                        Configure SFTP to access the remote machine.
                        Browser-based file management requires the
                        file management API integration.
                    </p>

                </div>

            </Panel>

        </div>
    );
}