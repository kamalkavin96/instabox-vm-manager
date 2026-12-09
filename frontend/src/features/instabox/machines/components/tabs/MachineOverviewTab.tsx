import type { Machine } from "../../types/machine.types";

import MachineOverview from "../MachineOverview";
// import MachineConnectionCard from "./MachineConnectionCard";

interface Props {
    machine: Machine;
}

export default function MachineOverviewTab({
    machine,
}: Readonly<Props>) {

    return (
        <div className="space-y-3">

            <MachineOverview machine={machine} />

            {/* <div className="grid gap-3 lg:grid-cols-2">

                <MachineConnectionCard
                    machineId={machine.machineId}
                    kind="ssh"
                    guestUser={machine.guestUser}
                />

                <MachineConnectionCard
                    machineId={machine.machineId}
                    kind="sftp"
                    guestUser={machine.guestUser}
                />

            </div> */}

        </div>
    );
}