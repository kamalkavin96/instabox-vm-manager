import type {
    AivenService,
    AivenLiveServiceArgs,
    AivenServiceProjectScope,
    AivenSupportedServiceType,
} from "../types/aivenService.types";


export const AIVEN_SUPPORTED_SERVICE_TYPES = [

    "pg",
    "kafka",
    "opensearch",
    "valkey",

] as const;


export const AIVEN_SERVICE_TYPE_LABELS:
    Record<AivenSupportedServiceType, string> = {

        pg: "PostgreSQL",

        kafka: "Apache Kafka",

        opensearch: "OpenSearch",

        valkey: "Valkey",

    };


export function normalizeServiceType(
    serviceType?: string | null,
): string {

    return serviceType
        ?.trim()
        .toLowerCase() ?? "";
}


export function normalizeServiceState(
    state?: string | null,
): string {

    return state
        ?.trim()
        .toUpperCase() || "UNKNOWN";
}


export function isSupportedServiceType(
    serviceType: string,
): serviceType is AivenSupportedServiceType {

    return AIVEN_SUPPORTED_SERVICE_TYPES.some(
        (type) => type === serviceType,
    );
}


export function getServiceTypeLabel(
    serviceType?: string | null,
): string {

    const type = normalizeServiceType(
        serviceType,
    );

    if (isSupportedServiceType(type)) {

        return AIVEN_SERVICE_TYPE_LABELS[type];

    }

    return serviceType || "Unknown";
}


export function isServiceRunning(
    service: AivenService,
): boolean {

    return normalizeServiceState(
        service.state,
    ) === "RUNNING";
}


export function isServicePoweredOff(
    service: AivenService,
): boolean {

    return normalizeServiceState(
        service.state,
    ) === "POWEROFF";
}


export function isServiceProtected(
    service: AivenService,
): boolean {

    return service.terminationProtection === true;
}


export function canPowerOnService(
    service: AivenService,
): boolean {

    return isServicePoweredOff(service);
}


export function canPowerOffService(
    service: AivenService,
): boolean {

    return (
        isServiceRunning(service) &&
        service.terminationProtection === false
    );
}


export function canDeleteService(
    service: AivenService,
): boolean {

    const state = normalizeServiceState(
        service.state,
    );

    return (
        service.terminationProtection === false &&
        (
            state === "RUNNING" ||
            state === "POWEROFF"
        )
    );
}


export function getServiceProjectScope(
    service: AivenService,
): AivenServiceProjectScope {

    return {

        organizationId:
            service.organizationId,

        projectId:
            service.projectId,

    };
}


export function getLiveServiceArgs(
    credentialId: number,
    service: AivenService,
): AivenLiveServiceArgs {

    return {

        credentialId,

        organizationId:
            service.organizationId,

        projectId:
            service.projectId,

        serviceName:
            service.serviceName,

    };
}


export function getServiceDetailsPath(
    serviceId: number,
): string {

    return `/aiven/services/${serviceId}`;
}


export function getServiceTypePath(
    serviceType?: string | null,
): string {

    switch (normalizeServiceType(serviceType)) {

        case "pg":
            return "/aiven/services/postgresql";

        case "kafka":
            return "/aiven/services/kafka";

        case "opensearch":
            return "/aiven/services/opensearch";

        case "valkey":
            return "/aiven/services/valkey";

        default:
            return "/aiven/services";

    }
}


export function formatServiceMemory(
    memoryMb?: number | null,
): string {

    if (
        memoryMb === null ||
        memoryMb === undefined ||
        !Number.isFinite(memoryMb) ||
        memoryMb < 0
    ) {

        return "—";

    }

    if (memoryMb < 1024) {

        return `${memoryMb} MB`;

    }

    const memoryGb = memoryMb / 1024;

    return `${Number(memoryGb.toFixed(2))} GB`;
}


export function formatServiceDisk(
    diskMb?: number | null,
): string {

    return formatServiceMemory(diskMb);
}


export function matchesServiceSearch(
    service: AivenService,
    search: string,
): boolean {

    const keyword = search
        .trim()
        .toLowerCase();

    if (!keyword) return true;

    return [

        service.serviceName,

        service.serviceType,

        getServiceTypeLabel(
            service.serviceType,
        ),

        service.serviceVersion,

        service.organizationId,

        service.projectId,

        service.plan,

        service.cloudName,

        service.cloudDescription,

        service.state,

        service.description,

    ].some(
        (value) =>
            value
                ?.toLowerCase()
                .includes(keyword),
    );
}