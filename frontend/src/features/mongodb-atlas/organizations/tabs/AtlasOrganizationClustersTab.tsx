import AtlasClustersWorkspace
    from "../../clusters/components/AtlasClustersWorkspace";

interface AtlasOrganizationClustersTabProps {
    accountId: string;
    organizationId: string;
}

export default function AtlasOrganizationClustersTab({
    accountId,
    organizationId,
}: AtlasOrganizationClustersTabProps) {

    return (
        <AtlasClustersWorkspace
            accountId={accountId}
            organizationId={organizationId}
            embedded
            showStats={false}
        />
    );
}
