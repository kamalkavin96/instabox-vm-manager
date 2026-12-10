import { ListChecks } from "lucide-react";

import {
    AppSectionCard,
} from "@/components/common/AppSectionCard";

import {
    AppDataTable,
    type AppTableColumn,
} from "@/components/common/AppDataTable";

import {
    AppStatusBadge,
} from "@/components/common/AppStatusBadge";

import type {
    PostgresSettingSchema,
} from "../postgresConfiguration.utils";


interface Props {

    schemas: PostgresSettingSchema[];

}


export function PostgresConfigurationSchema({
    schemas,
}: Props) {

    const columns:
        AppTableColumn<PostgresSettingSchema>[] = [

            {
                id: "property",

                header: "Property",

                cell: (row) => (

                    <div className="space-y-1">

                        <p className="font-mono text-xs">
                            {row.name}
                        </p>

                        <p className="max-w-md text-xs text-muted-foreground">
                            {row.description}
                        </p>

                    </div>

                ),
            },

            {
                id: "type",

                header: "Type",

                cell: () => "Integer",
            },

            {
                id: "minimum",

                header: "Minimum",

                cell: (row) =>
                    row.minimum ?? "—",
            },

            {
                id: "maximum",

                header: "Maximum",

                cell: (row) =>
                    row.maximum ?? "—",
            },

            {
                id: "default",

                header: "Default",

                cell: (row) =>
                    row.defaultValue ?? "—",
            },

            {
                id: "editable",

                header: "Access",

                cell: (row) => (

                    <AppStatusBadge
                        label={
                            row.readOnly
                                ? "Read Only"
                                : "Editable"
                        }
                        tone={
                            row.readOnly
                                ? "neutral"
                                : "success"
                        }
                    />

                ),
            },

        ];


    return (
        <AppSectionCard
            title="Supported Configuration Schema"
            description="Backend-approved PostgreSQL properties available in the synchronized provider schema."
            icon={ListChecks}
        >

            <AppDataTable
                data={schemas}
                columns={columns}
                getRowId={(row) => row.name}
                emptyTitle="No supported properties found"
                emptyDescription="Synchronize the configuration schema."
            />

        </AppSectionCard>
    );
}