import { useState } from "react";

import {
    RefreshCw,
    Eye,
    EyeOff,
    Loader2,
} from "lucide-react";

import { useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    useSyncOrganizationMachinesMutation,
} from "../services/organizationApi";

import {
    syncOrganizationSchema,
    type SyncOrganizationFormValues,
} from "../schemas/organization.schema";

import {
    getOrganizationError,
} from "../utils/organization.utils";

interface OrganizationSyncFormProps {
    organizationId: number;
}

export default function OrganizationSyncForm({

    organizationId,

}: Readonly<OrganizationSyncFormProps>) {

    const [showApiKey, setShowApiKey] = useState(false);

    const [syncMachines, { isLoading, reset: resetMutation }] =
        useSyncOrganizationMachinesMutation();

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<SyncOrganizationFormValues>({

        resolver: zodResolver(syncOrganizationSchema),

        defaultValues: {
            apiKey: "",
        },

    });

    const onSubmit = async (
        values: SyncOrganizationFormValues
    ) => {

        try {

            const response = await syncMachines({

                id: organizationId,

                apiKey: values.apiKey,

            }).unwrap();

            toast.success(
                response?.machineCount != null
                    ? `Machines synchronized. Total: ${response.machineCount}`
                    : "Machines synchronized successfully."
            );

            reset();

            resetMutation();

            setShowApiKey(false);

        } catch (error) {

            toast.error(
                getOrganizationError(
                    error,
                    "Failed to synchronize machines."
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

                Synchronization

            </h2>

            <p className="mt-1 text-xs text-muted-foreground">

                Synchronize virtual machines from the Instabox workspace.

            </p>

            <form
                onSubmit={handleSubmit(onSubmit)}
                className="mt-5 space-y-2"
            >

                <Label htmlFor="syncApiKey">

                    Instabox API Key

                </Label>

                <div className="
                    flex max-w-2xl flex-wrap
                    items-center gap-3
                ">

                    <div className="relative min-w-[200px] flex-1">

                        <Input
                            id="syncApiKey"
                            type={showApiKey ? "text" : "password"}
                            placeholder="ibk_..."
                            autoComplete="off"
                            disabled={isLoading}
                            className="pr-10 font-mono"
                            {...register("apiKey")}
                        />

                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={isLoading}
                            aria-label={
                                showApiKey
                                    ? "Hide API key"
                                    : "Show API key"
                            }
                            className="
                                absolute right-1 top-1/2
                                size-7 -translate-y-1/2
                                text-muted-foreground
                            "
                            onClick={() =>
                                setShowApiKey((previous) => !previous)
                            }
                        >

                            {showApiKey
                                ? <EyeOff className="size-4" />
                                : <Eye className="size-4" />}

                        </Button>

                    </div>

                    <Button
                        type="submit"
                        variant="outline"
                        disabled={isLoading}
                    >

                        {isLoading
                            ? <Loader2 className="size-4 animate-spin" />
                            : <RefreshCw className="size-4" />}

                        Sync Machines

                    </Button>

                </div>

                {errors.apiKey && (

                    <p className="text-xs text-destructive">

                        {errors.apiKey.message}

                    </p>

                )}

                <p className="text-xs text-muted-foreground">

                    Requires an API key with machines:read permission.

                </p>

            </form>

        </section>

    );

}