import FileManagerExplorer from
    "@/features/instabox/filemanager/components/FileManagerExplorer";

import { useParams } from "react-router";

export default function MachineFilesTab() {

    const { machineId } = useParams();
    return (
        <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">

            <FileManagerExplorer
                key={machineId}

                machineId={machineId}

                showMachineSelector={false}

                embedded
            />

        </div>
    );
}