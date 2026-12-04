import {
    DockerExplorer,
} from "@/features/instabox/docker";

interface Props {
    machineId: string;
}

export default function MachineDockerTab({
    machineId,
}: Readonly<Props>) {

    return (
        <DockerExplorer
            key={machineId}
            machineId={machineId}
            embedded
        />
    );
}