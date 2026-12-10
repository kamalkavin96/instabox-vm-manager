import type {
    AivenServiceProjectScope,
    AivenServiceProjectCredentialScope,
    AivenServiceIdentity,
    AivenLiveServiceArgs,
} from "../types/aivenService.types";


const ROOT = "aiven";

const encode = encodeURIComponent;


function projectPath({
    organizationId,
    projectId,
}: AivenServiceProjectScope): string {

    return `${ROOT}/organizations/${encode(organizationId)}/projects/${encode(projectId)}/services`;
}


function liveProjectPath({
    credentialId,
    organizationId,
    projectId,
}: AivenServiceProjectCredentialScope): string {

    return `${ROOT}/credentials/${credentialId}/organizations/${encode(organizationId)}/projects/${encode(projectId)}/services`;
}


function liveServicePath(
    args: AivenLiveServiceArgs,
): string {

    return `${liveProjectPath(args)}/${encode(args.serviceName)}`;
}


export const aivenServicePaths = {

    list: `${ROOT}/services`,

    details: (serviceId: number) =>
        `${ROOT}/services/${serviceId}`,

    access: (serviceId: number) =>
        `${ROOT}/services/${serviceId}/access`,

    byOrganization: (organizationId: string) =>
        `${ROOT}/organizations/${encode(organizationId)}/services`,

    byCredential: (credentialId: number) =>
        `${ROOT}/credentials/${credentialId}/services`,

    byProject: projectPath,

    liveDetails: liveServicePath,

    create: liveProjectPath,

    update: liveServicePath,

    delete: liveServicePath,

    sync: (
        args: AivenServiceProjectCredentialScope,
    ) =>
        `${liveProjectPath(args)}/sync`,

    powerOn: (args: AivenLiveServiceArgs) =>
        `${liveServicePath(args)}/power-on`,

    powerOff: (args: AivenLiveServiceArgs) =>
        `${liveServicePath(args)}/power-off`,

    settings: (args: AivenServiceIdentity) =>
        `${projectPath(args)}/${encode(args.serviceName)}/settings`,

} as const;