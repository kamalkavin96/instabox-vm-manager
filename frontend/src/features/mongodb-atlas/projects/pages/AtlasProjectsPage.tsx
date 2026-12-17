import AtlasBreadcrumb
    from "../../common/components/AtlasBreadcrumb";

import AtlasProjectsWorkspace
    from "../components/AtlasProjectsWorkspace";

export default function AtlasProjectsPage() {

    return (
        <div className="space-y-6">

            <AtlasBreadcrumb
                items={[
                    {
                        label: "Projects",
                    },
                ]}
            />

            <AtlasProjectsWorkspace />

        </div>
    );
}