import AtlasProjectsWorkspace
    from "../../projects/components/AtlasProjectsWorkspace";

interface AtlasOrganizationProjectsTabProps {
    accountId: string;
    organizationId: string;
}

export default function AtlasOrganizationProjectsTab({
    accountId,
    organizationId,
}: AtlasOrganizationProjectsTabProps) {

    return (
        <AtlasProjectsWorkspace
            accountId={accountId}
            organizationId={organizationId}
            embedded
            showStats={false}
        />
    );
}
