import {
    PortExplorer,
} from "@/features/instabox/ports";

// Assumes PortExplorer is exported by the Ports feature
// and supports machineId and embedded props.

interface Props {
    machineId: string;
}

export default function MachinePortsTab({
    machineId,
}: Readonly<Props>) {

    return (
        <PortExplorer
            key={machineId}
            machineId={machineId}
            embedded
        />
    );
}