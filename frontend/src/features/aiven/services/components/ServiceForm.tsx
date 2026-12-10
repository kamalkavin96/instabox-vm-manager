import type {
    FormEvent,
    ReactNode,
} from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
    AIVEN_SUPPORTED_SERVICE_TYPES,
    getServiceTypeLabel,
} from "../utils/aivenService.utils";

import type {
    ServiceFormValues,
    ServiceFormErrors,
} from "../utils/aivenServiceValidation.utils";


interface ServiceFormProps {

    formId: string;

    values: ServiceFormValues;

    errors: ServiceFormErrors;

    isEdit: boolean;

    busy?: boolean;

    fixedServiceType?: string;

    onChange: <K extends keyof ServiceFormValues>(
        key: K,
        value: ServiceFormValues[K],
    ) => void;

    onSubmit: (
        event: FormEvent<HTMLFormElement>,
    ) => void;
}


export function ServiceForm({
    formId,
    values,
    errors,
    isEdit,
    busy,
    fixedServiceType,
    onChange,
    onSubmit,
}: ServiceFormProps) {

    return (
        <form
            id={formId}
            onSubmit={onSubmit}
        >

            <fieldset
                disabled={busy}
                className="space-y-5"
            >

                <FormSection title="General Configuration">

                    <FormField
                        id={`${formId}-name`}
                        label="Service Name"
                        error={errors.serviceName}
                    >

                        <Input
                            id={`${formId}-name`}
                            value={values.serviceName}
                            maxLength={64}
                            readOnly={isEdit}
                            required
                            onChange={(event) =>
                                onChange(
                                    "serviceName",
                                    event.target.value,
                                )
                            }
                        />

                    </FormField>


                    <FormField
                        id={`${formId}-type`}
                        label="Service Type"
                        error={errors.serviceType}
                    >

                        <select
                            id={`${formId}-type`}
                            value={values.serviceType}
                            disabled={
                                isEdit ||
                                Boolean(fixedServiceType)
                            }
                            className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                            onChange={(event) =>
                                onChange(
                                    "serviceType",
                                    event.target.value,
                                )
                            }
                        >

                            {!AIVEN_SUPPORTED_SERVICE_TYPES.some(
                                (type) =>
                                    type === values.serviceType,
                            ) && (

                                <option value={values.serviceType}>
                                    {values.serviceType}
                                </option>

                            )}

                            {AIVEN_SUPPORTED_SERVICE_TYPES.map(
                                (type) => (

                                    <option
                                        key={type}
                                        value={type}
                                    >
                                        {getServiceTypeLabel(type)}
                                    </option>

                                ),
                            )}

                        </select>

                    </FormField>

                </FormSection>


                <FormSection title="Infrastructure">

                    <FormField
                        id={`${formId}-plan`}
                        label="Service Plan"
                        error={errors.plan}
                        description="Enter a valid Aiven plan identifier."
                    >

                        <Input
                            id={`${formId}-plan`}
                            value={values.plan}
                            maxLength={128}
                            required={!isEdit}
                            placeholder="free-1-5gb"
                            onChange={(event) =>
                                onChange(
                                    "plan",
                                    event.target.value,
                                )
                            }
                        />

                    </FormField>


                    <FormField
                        id={`${formId}-cloud`}
                        label="Cloud Name"
                        error={errors.cloud}
                    >

                        <Input
                            id={`${formId}-cloud`}
                            value={values.cloud}
                            maxLength={256}
                            placeholder="Enter cloud identifier"
                            onChange={(event) =>
                                onChange(
                                    "cloud",
                                    event.target.value,
                                )
                            }
                        />

                    </FormField>


                    <FormField
                        id={`${formId}-disk`}
                        label="Disk Space (MB)"
                        error={errors.diskSpaceMb}
                    >

                        <Input
                            id={`${formId}-disk`}
                            type="number"
                            min={0}
                            step={1}
                            value={values.diskSpaceMb}
                            onChange={(event) =>
                                onChange(
                                    "diskSpaceMb",
                                    event.target.value,
                                )
                            }
                        />

                    </FormField>

                </FormSection>


                <FormSection title="Protection and Networking">

                    <FormField
                        id={`${formId}-protection`}
                        label="Termination Protection"
                    >

                        <select
                            id={`${formId}-protection`}
                            value={values.terminationProtection}
                            className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                            onChange={(event) => {

                                const value = event.target.value;

                                if (
                                    value === "" ||
                                    value === "true" ||
                                    value === "false"
                                ) {

                                    onChange(
                                        "terminationProtection",
                                        value,
                                    );

                                }

                            }}
                        >

                            <option value="">
                                {isEdit
                                    ? "Leave unchanged"
                                    : "Provider default"}
                            </option>

                            <option value="true">
                                Enabled
                            </option>

                            <option value="false">
                                Disabled
                            </option>

                        </select>

                    </FormField>


                    <FormField
                        id={`${formId}-vpc`}
                        label="Project VPC ID"
                        error={errors.projectVpcId}
                    >

                        <Input
                            id={`${formId}-vpc`}
                            value={values.projectVpcId}
                            maxLength={36}
                            onChange={(event) =>
                                onChange(
                                    "projectVpcId",
                                    event.target.value,
                                )
                            }
                        />

                    </FormField>


                    <FormField
                        id={`${formId}-cmk`}
                        label="Customer Managed Key ID"
                        error={errors.cmkId}
                        description={
                            isEdit
                                ? "Leave blank to preserve the existing configuration."
                                : "Optional customer-managed encryption key identifier."
                        }
                    >

                        <Input
                            id={`${formId}-cmk`}
                            value={values.cmkId}
                            maxLength={36}
                            onChange={(event) =>
                                onChange(
                                    "cmkId",
                                    event.target.value,
                                )
                            }
                        />

                    </FormField>

                </FormSection>


                <FormSection title="Additional Configuration">

                    {!isEdit && (

                        <FormField
                            id={`${formId}-tags`}
                            label="Service Tags (JSON)"
                            error={errors.tags}
                        >

                            <Textarea
                                id={`${formId}-tags`}
                                rows={4}
                                className="font-mono text-xs"
                                value={values.tags}
                                onChange={(event) =>
                                    onChange(
                                        "tags",
                                        event.target.value,
                                    )
                                }
                            />

                        </FormField>

                    )}


                    <FormField
                        id={`${formId}-emails`}
                        label="Technical Emails"
                        error={errors.technicalEmails}
                        description={
                            isEdit
                                ? "Leave blank to preserve existing emails. Enter the complete replacement list to update."
                                : "One email per line. Maximum 10 emails."
                        }
                    >

                        <Textarea
                            id={`${formId}-emails`}
                            rows={3}
                            value={values.technicalEmails}
                            onChange={(event) =>
                                onChange(
                                    "technicalEmails",
                                    event.target.value,
                                )
                            }
                        />

                    </FormField>

                </FormSection>

            </fieldset>

        </form>
    );
}


function FormSection({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {

    return (
        <section className="space-y-4 rounded-lg border p-4">

            <h3 className="text-sm font-semibold">
                {title}
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">

                {children}

            </div>

        </section>
    );
}


function FormField({
    id,
    label,
    error,
    description,
    children,
}: {
    id: string;
    label: string;
    error?: string;
    description?: string;
    children: ReactNode;
}) {

    return (
        <div className="min-w-0 space-y-2">

            <Label htmlFor={id}>
                {label}
            </Label>

            {children}

            {description && (

                <p className="text-xs text-muted-foreground">
                    {description}
                </p>

            )}

            {error && (

                <p
                    role="alert"
                    className="text-xs text-destructive"
                >
                    {error}
                </p>

            )}

        </div>
    );
}