import FileManagerExplorer from
    "../components/FileManagerExplorer";

export default function FileManagerPage() {

    return (
        <div className="
            flex h-full min-h-0 min-w-0
            flex-col overflow-hidden
        ">

            <FileManagerExplorer
                showMachineSelector={true}
            />

        </div>
    );
}