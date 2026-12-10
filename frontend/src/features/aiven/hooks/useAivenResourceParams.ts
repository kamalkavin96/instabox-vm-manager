import { useParams } from "react-router-dom";

import { skipToken } from "@reduxjs/toolkit/query";

import {
    useAivenCredential,
} from "./useAivenCredential";

import {
    parseAivenId,
    parseAivenResourceName,
} from "../utils/aivenValidation.utils";

import type {
    AivenCredentialArgs,
    AivenAccountArgs,
    AivenOrganizationArgs,
    AivenProjectArgs,
    AivenServiceArgs,
} from "../types/aiven.common.types";


export function useAivenResourceParams() {

    const params = useParams();

    const {
        credentialId: selectedCredentialId,
    } = useAivenCredential();


    const credentialId =
        params.credentialId !== undefined
            ? parseAivenId(params.credentialId)
            : selectedCredentialId;


    const accountId =
        parseAivenResourceName(params.accountId);

    const organizationId =
        parseAivenResourceName(params.organizationId);

    const projectId =
        parseAivenResourceName(params.projectId);

    const serviceId =
        parseAivenId(params.serviceId);

    const projectName =
        parseAivenResourceName(params.projectName) ??
        projectId;

    const serviceName =
        parseAivenResourceName(params.serviceName);


    const hasCredential = credentialId !== null;

    const hasAccount = accountId !== null;

    const hasOrganization = organizationId !== null;

    const hasProject =
        projectId !== null ||
        projectName !== null;

    const hasService =
        serviceId !== null ||
        serviceName !== null;


    const hasInvalidCredentialParam =
        params.credentialId !== undefined &&
        credentialId === null;


    const credentialArgs:
        AivenCredentialArgs | typeof skipToken =

        credentialId !== null

            ? { credentialId }

            : skipToken;


    const accountArgs:
        AivenAccountArgs | typeof skipToken =

        credentialId !== null &&
        accountId !== null

            ? {
                credentialId,
                accountId,
            }

            : skipToken;


    const organizationArgs:
        AivenOrganizationArgs | typeof skipToken =

        credentialId !== null &&
        organizationId !== null

            ? {
                credentialId,
                organizationId,
            }

            : skipToken;


    const projectArgs:
        AivenProjectArgs | typeof skipToken =

        credentialId !== null &&
        organizationId !== null &&
        projectId !== null

            ? {
                credentialId,
                organizationId,
                projectId,
            }

            : skipToken;


    const serviceArgs:
        AivenServiceArgs | typeof skipToken =

        credentialId !== null &&
        serviceId !== null

            ? {
                credentialId,
                serviceId,
            }

            : skipToken;


    return {
        credentialId,
        accountId,
        organizationId,
        projectId,
        serviceId,
        projectName,
        serviceName,

        hasCredential,
        hasAccount,
        hasOrganization,
        hasProject,
        hasService,
        hasInvalidCredentialParam,

        credentialArgs,
        accountArgs,
        organizationArgs,
        projectArgs,
        serviceArgs,
    };

}