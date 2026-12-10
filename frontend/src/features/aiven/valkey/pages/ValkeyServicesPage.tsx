import { Zap } from "lucide-react";

import {
    ServicesWorkspace,
} from "../../services/pages/ServicesPage";


export default function ValkeyServicesPage() {

    return (
        <ServicesWorkspace
            title="Valkey"
            serviceType="valkey"
            icon={Zap}
        />
    );
}