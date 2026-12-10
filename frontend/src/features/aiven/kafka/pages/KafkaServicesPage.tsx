import { Workflow } from "lucide-react";

import {
    ServicesWorkspace,
} from "../../services/pages/ServicesPage";


export default function KafkaServicesPage() {

    return (
        <ServicesWorkspace
            title="Apache Kafka"
            serviceType="kafka"
            icon={Workflow}
        />
    );
}