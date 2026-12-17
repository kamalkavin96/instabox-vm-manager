import AtlasOrganizationsWorkspace
    from "../../organizations/components/AtlasOrganizationsWorkspace";

interface AtlasAccountOrganizationsTabProps {
    accountId: string;
}

export default function AtlasAccountOrganizationsTab({
    accountId,
}: AtlasAccountOrganizationsTabProps) {

    return (
        <AtlasOrganizationsWorkspace
            accountId={accountId}
            embedded
            showStats={false}
        />
    );
}
