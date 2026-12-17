import AtlasClustersWorkspace
    from "../../clusters/components/AtlasClustersWorkspace";

interface AtlasAccountClustersTabProps {
    accountId: string;
}

export default function AtlasAccountClustersTab({
    accountId,
}: AtlasAccountClustersTabProps) {

    return (
        <AtlasClustersWorkspace
            accountId={accountId}
            embedded
            showStats={false}
        />
    );
}
