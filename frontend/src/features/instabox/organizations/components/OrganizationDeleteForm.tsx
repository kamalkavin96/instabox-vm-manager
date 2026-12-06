import { useState } from "react";

import {
    Trash2,
    Loader2,
    AlertTriangle,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import type { Organization } from "../types/organization.types";

import {
    useDeleteOrganizationMutation,
} from "../services/organizationApi";

import {
    getOrganizationError,
} from "../utils/organization.utils";

interface OrganizationDeleteFormProps {
    organization: Organization;
}

export default function OrganizationDeleteForm({

    organization,

}: Readonly<OrganizationDeleteFormProps>) {

    const navigate = useNavigate();

    const [confirmation, setConfirmation] = useState("");

    const [deleteOrganization, { isLoading }] =
        useDeleteOrganizationMutation();

    const confirmationMatches =
        confirmation.trim() === organization.organizationName &&
        confirmation.trim().length > 0;

    const handleDelete = async () => {

        if (!confirmationMatches || isLoading) return;

        try {

            await deleteOrganization(organization.organizationId).unwrap();

            toast.success("Organization removed successfully.");

            navigate("/instabox/organizations", {
                replace: true,
            });

        } catch (error) {

            toast.error(
                getOrganizationError(
                    error,
                    "Failed to delete organization."
                )
            );

        }

    };

    return (

        <section className="
            rounded-md border border-destructive/30
            bg-card p-5
        ">

            <div className="flex items-center gap-2">

                <AlertTriangle className="size-4 text-destructive" />

                <h2 className="text-base font-semibold text-destructive">

                    Danger Zone

                </h2>

            </div>

            <div className="mt-4 space-y-2">

                <h3 className="text-sm font-semibold">

                    Delete Local Organization

                </h3>

                <p className="max-w-2xl text-xs text-muted-foreground">

                    Removes the organization and its synced machine
                    records from the local database.

                </p>

                <p className="text-xs text-muted-foreground">

                    Type{" "}

                    <strong className="text-foreground">

                        {organization.organizationName}

                    </strong>

                    {" "}to confirm deletion.

                </p>

            </div>

            <form
                className="mt-4 space-y-2"
                onSubmit={(event) => {

                    event.preventDefault();

                    void handleDelete();

                }}
            >

                <Label htmlFor="deleteConfirmation">

                    Confirm Organization Name

                </Label>

                <div className="
                    flex max-w-2xl flex-wrap
                    items-center gap-3
                ">

                    <Input
                        id="deleteConfirmation"
                        value={confirmation}
                        placeholder={organization.organizationName}
                        disabled={isLoading}
                        className="min-w-[200px] flex-1"
                        onChange={(event) =>
                            setConfirmation(event.target.value)
                        }
                    />

                    <Button
                        type="submit"
                        variant="destructive"
                        disabled={
                            !confirmationMatches || isLoading
                        }
                    >

                        {isLoading
                            ? <Loader2 className="size-4 animate-spin" />
                            : <Trash2 className="size-4" />}

                        Delete Organization

                    </Button>

                </div>

            </form>

        </section>

    );

}