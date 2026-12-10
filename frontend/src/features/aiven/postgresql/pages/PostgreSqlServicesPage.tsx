import { Database } from "lucide-react";

import {
    ServicesWorkspace,
} from "../../services/pages/ServicesPage";


export default function PostgreSqlServicesPage() {

    return (
        <ServicesWorkspace
            title="PostgreSQL"
            serviceType="pg"
            icon={Database}
        />
    );
}