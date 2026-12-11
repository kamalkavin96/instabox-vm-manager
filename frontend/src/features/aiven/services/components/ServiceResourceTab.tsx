import { Server } from "lucide-react";

import {
    useGetAivenServicesByProjectQuery,
    useGetAivenServicesByOrganizationQuery,
} from "../services/aivenServiceApi";

import { ServiceTable } from "./ServiceTable";

import type {
    AivenService,
} from "../types/aivenService.types";


type ServiceResourceTabProps =

    | {
        scope: "project";
        projectId: string;
    }

    | {
        scope: "organization";
        organizationId: string;
    };


const EMPTY_SERVICES: AivenService[] = [];


export function ServiceResourceTab(
    props: ServiceResourceTabProps,
) {

    const projectId =
        props.scope === "project"
            ? props.projectId
            : "";

    const organizationId =
        props.scope === "organization"
            ? props.organizationId
            : "";


    const projectQuery = useGetAivenServicesByProjectQuery(
        projectId,
        {
            skip: props.scope !== "project" || !projectId,
        },
    );


    const organizationQuery =
        useGetAivenServicesByOrganizationQuery(
            organizationId,
            {
                skip:
                    props.scope !== "organization"
                    || !organizationId,
            },
        );


    const query =
        props.scope === "project"
            ? projectQuery
            : organizationQuery;


    const services = query.currentData ?? EMPTY_SERVICES;


    return (
        <div className="space-y-3">

            <div className="
                flex items-center gap-2
                rounded-lg border bg-card px-4 py-3
            ">

                <Server className="size-4 text-primary" />

                <span className="text-sm font-medium">
                    Services
                </span>

                {!query.isLoading && !query.isError && (

                    <span className="
                        rounded-md bg-muted px-2 py-0.5
                        text-xs font-medium
                    ">
                        {services.length}
                    </span>

                )}

            </div>


            <ServiceTable
                services={services}
                isLoading={query.isLoading}
                isFetching={query.isFetching}
                isError={query.isError}
                error={query.error}
                onRefresh={() => {
                    if (!query.isUninitialized) {
                        query.refetch();
                    }
                }}
                showProject={props.scope === "organization"}
                showOrganization={false}
            />

        </div>
    );
}