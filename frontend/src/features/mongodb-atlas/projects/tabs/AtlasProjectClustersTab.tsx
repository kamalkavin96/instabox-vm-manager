import AtlasClustersWorkspace
    from "../../clusters/components/AtlasClustersWorkspace";

interface AtlasProjectClustersTabProps {
    accountId: string;
    organizationId: string;
    projectId: string;
}

export default function AtlasProjectClustersTab({
    accountId,
    organizationId,
    projectId,
}: AtlasProjectClustersTabProps) {

    return (
        <AtlasClustersWorkspace
            accountId={accountId}
            organizationId={organizationId}
            projectId={projectId}
            embedded
            showStats={false}
        />
    );
}
