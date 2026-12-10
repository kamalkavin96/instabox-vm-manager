import { SlidersHorizontal } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

import {
    AppSectionCard,
} from "@/components/common/AppSectionCard";

import {
    AppStatusBadge,
} from "@/components/common/AppStatusBadge";

import type {

    PostgresSettingName,

    PostgresSettingSchema,

    PostgresSettingValues,

} from "../postgresConfiguration.utils";


interface Props {

    schemas: PostgresSettingSchema[];

    values: PostgresSettingValues;

    original: PostgresSettingValues;

    errors: Partial<Record<PostgresSettingName, string>>;

    disabled?: boolean;

    onChange: (
        name: PostgresSettingName,
        value: string,
    ) => void;

    onReset: () => void;

}


export function PostgresConfigurationEditor({

    schemas,

    values,

    original,

    errors,

    disabled = false,

    onChange,

    onReset,

}: Props) {

    return (
        <AppSectionCard
            title="PostgreSQL Settings"
            description="Modify only the supported configuration properties."
            icon={SlidersHorizontal}
            actions={

                <Button
                    variant="outline"
                    size="sm"
                    disabled={disabled}
                    onClick={onReset}
                >
                    Reset Changes
                </Button>

            }
        >

            <div className="space-y-3">

                {schemas.length === 0 && (

                    <p className="text-sm text-muted-foreground">
                        Synchronize the schema to load editable settings.
                    </p>

                )}


                {schemas.map((schema) => {

                    const value =
                        values[schema.name] ?? "";

                    const previous =
                        original[schema.name] ?? "";

                    const changed =
                        value !== previous;


                    return (
                        <div
                            key={schema.name}
                            className="space-y-3 rounded-lg border p-4"
                        >

                            <div className="flex flex-wrap items-center gap-2">

                                <Label
                                    htmlFor={`pg-${schema.name}`}
                                    className="font-mono text-sm"
                                >
                                    {schema.name}
                                </Label>


                                {changed && (

                                    <AppStatusBadge
                                        label="Modified"
                                        tone="warning"
                                    />

                                )}


                                {schema.readOnly && (

                                    <AppStatusBadge
                                        label="Read Only"
                                        tone="neutral"
                                    />

                                )}

                            </div>


                            {schema.description && (

                                <p className="text-xs text-muted-foreground">
                                    {schema.description}
                                </p>

                            )}


                            <div className="grid gap-4 sm:grid-cols-2">

                                <div className="space-y-1">

                                    <p className="text-xs text-muted-foreground">
                                        Current Configured Value
                                    </p>

                                    <p className="font-mono text-sm">
                                        {previous || "Not explicitly configured"}
                                    </p>

                                </div>


                                <div className="space-y-1">

                                    <p className="text-xs text-muted-foreground">
                                        New Value
                                    </p>

                                    <Input
                                        id={`pg-${schema.name}`}
                                        type="number"
                                        step={1}
                                        min={schema.minimum}
                                        max={schema.maximum}
                                        value={value}
                                        disabled={
                                            disabled ||
                                            schema.readOnly
                                        }
                                        placeholder={
                                            schema.defaultValue === undefined
                                                ? "Not configured"
                                                : `Default: ${schema.defaultValue}`
                                        }
                                        aria-invalid={
                                            Boolean(errors[schema.name])
                                        }
                                        onChange={(event) =>
                                            onChange(
                                                schema.name,
                                                event.target.value,
                                            )
                                        }
                                    />

                                </div>

                            </div>


                            <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">

                                <span>
                                    Min: {schema.minimum ?? "—"}
                                </span>

                                <span>
                                    Max: {schema.maximum ?? "—"}
                                </span>

                                <span>
                                    Default: {schema.defaultValue ?? "—"}
                                </span>

                            </div>


                            {errors[schema.name] && (

                                <p
                                    role="alert"
                                    className="text-xs text-destructive"
                                >
                                    {errors[schema.name]}
                                </p>

                            )}

                        </div>
                    );

                })}


                <p className="text-xs text-muted-foreground">

                    Empty values are omitted from updates.
                    Clearing a field does not reset the provider setting.

                </p>

            </div>

        </AppSectionCard>
    );
}