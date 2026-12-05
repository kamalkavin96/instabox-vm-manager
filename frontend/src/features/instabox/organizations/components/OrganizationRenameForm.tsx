import { Save, Loader2 } from "lucide-react";

import { useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import type { Organization } from "../types/organization.types";

import {
    useUpdateOrganizationMutation,
} from "../services/organizationApi";

import {
    renameOrganizationSchema,
    type RenameOrganizationFormValues,
} from "../schemas/organization.schema";

import {
    getOrganizationError,
} from "../utils/organization.utils";

interface OrganizationRenameFormProps {
    organization: Organization;
}

export default function OrganizationRenameForm({

    organization,

}: Readonly<OrganizationRenameFormProps>) {

    const [updateOrganization, { isLoading }] =
        useUpdateOrganizationMutation();

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isDirty },
    } = useForm<RenameOrganizationFormValues>({

        resolver: zodResolver(renameOrganizationSchema),

        defaultValues: {
            organizationName: organization.organizationName,
        },

    });

    const onSubmit = async (
        values: RenameOrganizationFormValues
    ) => {

        try {

            await updateOrganization({

                organizationId: organization.organizationId,

                organizationName: values.organizationName,

            }).unwrap();

            reset(values);

            toast.success("Organization renamed successfully.");

        } catch (error) {

            toast.error(
                getOrganizationError(
                    error,
                    "Failed to rename organization."
                )
            );

        }

    };

    return (

        <section className="
            rounded-md border border-border
            bg-card p-5
        ">

            <h2 className="text-base font-semibold">

                General Settings

            </h2>

            <p className="mt-1 text-xs text-muted-foreground">

                Manage the organization display name.

            </p>

            <form
                onSubmit={handleSubmit(onSubmit)}
                className="mt-5 space-y-2"
            >

                <Label htmlFor="renameOrganization">

                    Organization Name

                </Label>

                <div className="
                    flex max-w-2xl flex-wrap
                    items-center gap-3
                ">

                    <Input
                        id="renameOrganization"
                        className="min-w-[200px] flex-1"
                        disabled={isLoading}
                        {...register("organizationName")}
                    />

                    <Button
                        type="submit"
                        disabled={isLoading || !isDirty}
                    >

                        {isLoading
                            ? <Loader2 className="size-4 animate-spin" />
                            : <Save className="size-4" />}

                        Save Changes

                    </Button>

                </div>

                {errors.organizationName && (

                    <p className="text-xs text-destructive">

                        {errors.organizationName.message}

                    </p>

                )}

            </form>

        </section>

    );

}