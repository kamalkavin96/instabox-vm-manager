import AtlasBreadcrumb from "../../common/components/AtlasBreadcrumb";

import AtlasClustersWorkspace from "../components/AtlasClustersWorkspace";

export default function AtlasClustersPage() {

    return (
        <div className="space-y-6">

            <AtlasBreadcrumb
                items={[
                    {
                        label: "Clusters",
                    },
                ]}
            />

            <AtlasClustersWorkspace />

        </div>
    );
}
