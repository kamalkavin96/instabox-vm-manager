import type {
    AivenService,
    AivenServiceCreateRequest,
    AivenServiceUpdateRequest,
    AivenSupportedServiceType,
} from "../types/aivenService.types";

import {
    isSupportedServiceType,
} from "./aivenService.utils";


export interface ServiceFormValues {

    serviceName: string;
    serviceType: string;

    plan: string;
    cloud: string;

    diskSpaceMb: string;

    terminationProtection: "" | "true" | "false";

    projectVpcId: string;
    cmkId: string;

    tags: string;
    technicalEmails: string;
}


export type ServiceFormErrors =
    Partial<Record<keyof ServiceFormValues, string>>;


export function createServiceFormValues(
    service?: AivenService,
    defaultServiceType?: AivenSupportedServiceType,
): ServiceFormValues {

    return {

        serviceName: service?.serviceName ?? "",

        serviceType:
            service?.serviceType ??
            defaultServiceType ??
            "pg",

        plan: service?.plan ?? "",

        cloud: service?.cloudName ?? "",

        diskSpaceMb:
            service?.diskSpaceMb?.toString() ?? "",

        terminationProtection:
            service?.terminationProtection == null
                ? ""
                : service.terminationProtection
                    ? "true"
                    : "false",

        projectVpcId: service?.projectVpcId ?? "",

        cmkId: "",

        tags: "{}",

        technicalEmails: "",

    };
}


export function parseServiceTags(
    value: string,
): Record<string, string> {

    const parsed: unknown =
        JSON.parse(value.trim() || "{}");

    if (
        parsed === null ||
        typeof parsed !== "object" ||
        Array.isArray(parsed) ||
        !Object.values(parsed).every(
            (item) => typeof item === "string",
        )
    ) {
        throw new Error(
            "Tags must contain string values.",
        );
    }

    return parsed as Record<string, string>;
}


export function parseTechnicalEmails(value: string) {

    return [...new Set(
        value
            .split(/[\n,]/)
            .map((email) => email.trim())
            .filter(Boolean),
    )].map((email) => ({ email }));
}


export function validateServiceForm(
    values: ServiceFormValues,
    isEdit: boolean,
): ServiceFormErrors {

    const errors: ServiceFormErrors = {};

    const name = values.serviceName.trim();

    const plan = values.plan.trim();

    if (!isEdit) {

        if (!name || name.length > 64) {

            errors.serviceName =
                "Service name must contain 1–64 characters.";

        }

        if (!isSupportedServiceType(values.serviceType)) {

            errors.serviceType =
                "Select a supported service type.";

        }

    }


    if (
        (!isEdit && !plan) ||
        plan.length > 128
    ) {

        errors.plan =
            "Enter a valid plan with a maximum of 128 characters.";

    }


    if (values.cloud.trim().length > 256) {

        errors.cloud =
            "Cloud name cannot exceed 256 characters.";

    }


    if (values.diskSpaceMb.trim()) {

        const disk = Number(values.diskSpaceMb);

        if (
            !Number.isSafeInteger(disk) ||
            disk < 0
        ) {

            errors.diskSpaceMb =
                "Enter a non-negative integer.";

        }

    }


    if (
        values.projectVpcId.trim() &&
        values.projectVpcId.trim().length !== 36
    ) {

        errors.projectVpcId =
            "Project VPC ID must contain exactly 36 characters.";

    }


    if (
        values.cmkId.trim() &&
        values.cmkId.trim().length !== 36
    ) {

        errors.cmkId =
            "CMK ID must contain exactly 36 characters.";

    }


    if (!isEdit) {

        try {

            parseServiceTags(values.tags);

        } catch {

            errors.tags =
                "Enter a valid JSON object with string values.";

        }

    }


    const emails =
        parseTechnicalEmails(values.technicalEmails);

    if (emails.length > 10) {

        errors.technicalEmails =
            "A maximum of 10 technical emails is allowed.";

    } else if (

        emails.some(
            ({ email }) =>
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
        )

    ) {

        errors.technicalEmails =
            "Enter valid email addresses.";

    }

    return errors;
}


export function buildServiceCreateRequest(
    values: ServiceFormValues,
): AivenServiceCreateRequest {

    const emails =
        parseTechnicalEmails(values.technicalEmails);

    return {

        service_name: values.serviceName.trim(),

        service_type: values.serviceType,

        plan: values.plan.trim(),

        cloud:
            values.cloud.trim() || undefined,

        disk_space_mb:
            values.diskSpaceMb.trim()
                ? Number(values.diskSpaceMb)
                : undefined,

        termination_protection:
            values.terminationProtection === ""
                ? undefined
                : values.terminationProtection === "true",

        project_vpc_id:
            values.projectVpcId.trim() || undefined,

        cmk_id:
            values.cmkId.trim() || undefined,

        tags: parseServiceTags(values.tags),

        tech_emails:
            emails.length ? emails : undefined,

    };
}


export function buildServiceUpdateRequest(
    values: ServiceFormValues,
    service: AivenService,
): AivenServiceUpdateRequest {

    const request: AivenServiceUpdateRequest = {};

    const plan = values.plan.trim();

    const cloud = values.cloud.trim();

    const projectVpcId =
        values.projectVpcId.trim();


    if (plan && plan !== service.plan) {

        request.plan = plan;

    }


    if (cloud && cloud !== service.cloudName) {

        request.cloud = cloud;

    }


    if (values.diskSpaceMb.trim()) {

        const disk = Number(values.diskSpaceMb);

        if (disk !== service.diskSpaceMb) {

            request.disk_space_mb = disk;

        }

    }


    if (values.terminationProtection !== "") {

        const protection =
            values.terminationProtection === "true";

        if (protection !== service.terminationProtection) {

            request.termination_protection =
                protection;

        }

    }


    if (
        projectVpcId &&
        projectVpcId !== service.projectVpcId
    ) {

        request.project_vpc_id = projectVpcId;

    }


    if (values.cmkId.trim()) {

        request.cmk_id = values.cmkId.trim();

    }


    if (values.technicalEmails.trim()) {

        request.tech_emails =
            parseTechnicalEmails(
                values.technicalEmails,
            );

    }

    return request;
}