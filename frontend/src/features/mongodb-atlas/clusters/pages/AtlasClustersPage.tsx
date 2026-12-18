import { Server } from "lucide-react";

import AppPageHeader from "@/components/common/AppPageHeader";

import AtlasClustersWorkspace from "../components/AtlasClustersWorkspace";

export default function AtlasClustersPage() {

    return (

        <div className="min-w-0 space-y-4">

            <AppPageHeader
                title="Clusters"
                breadcrumb="MongoDB Atlas / Clusters"
                icon={<Server className="size-5" />}
            />

            <AtlasClustersWorkspace />

        </div>

    );

}