import { Search } from "lucide-react";

import {
    ServicesWorkspace,
} from "../../services/pages/ServicesPage";


export default function OpenSearchServicesPage() {

    return (
        <ServicesWorkspace
            title="OpenSearch"
            serviceType="opensearch"
            icon={Search}
        />
    );
}