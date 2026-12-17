import AtlasProjectsWorkspace
    from "../../projects/components/AtlasProjectsWorkspace";

interface AtlasAccountProjectsTabProps {
    accountId: string;
}

export default function AtlasAccountProjectsTab({
    accountId,
}: AtlasAccountProjectsTabProps) {

    return (
        <AtlasProjectsWorkspace
            accountId={accountId}
            embedded
            showStats={false}
        />
    );
}
