import AtlasBreadcrumb
    from "../../common/components/AtlasBreadcrumb";

import AtlasOrganizationsWorkspace
    from "../components/AtlasOrganizationsWorkspace";


export default function AtlasOrganizationsPage() {

    return (

        <div className="space-y-6">

            <AtlasBreadcrumb

                items={[

                    {
                        label: "Organizations",
                    },

                ]}

            />

            <AtlasOrganizationsWorkspace />

        </div>

    );

}