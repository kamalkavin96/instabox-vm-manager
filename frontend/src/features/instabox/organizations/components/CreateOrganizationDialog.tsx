import { useState } from "react";

import {
    Building2,
    Eye,
    EyeOff,
    Loader2,
    Plus,
} from "lucide-react";

import { useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import {
    useCreateOrganizationMutation,
} from "../services/organizationApi";

import {
    createOrganizationSchema,
    type CreateOrganizationFormValues,
} from "../schemas/organization.schema";

import {
    getOrganizationError,
} from "../utils/organization.utils";

interface CreateOrganizationDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export default function CreateOrganizationDialog({

    open,

    onOpenChange,

}: Readonly<CreateOrganizationDialogProps>) {

    const [showApiKey, setShowApiKey] = useState(false);

    const [createOrganization, { isLoading, reset: resetMutation }] =
        useCreateOrganizationMutation();

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<CreateOrganizationFormValues>({

        resolver: zodResolver(createOrganizationSchema),

        defaultValues: {
            organizationName: "",
            apiKey: "",
        },

    });

    const closeDialog = () => {

        reset();

        resetMutation();

        setShowApiKey(false);

        onOpenChange(false);

    };

    const onSubmit = async (
        values: CreateOrganizationFormValues
    ) => {

        try {

            await createOrganization(values).unwrap();

            toast.success("Organization created successfully.");

            closeDialog();

        } catch (error) {

            toast.error(
                getOrganizationError(
                    error,
                    "Failed to create organization."
                )
            );

        }

    };

    return (

        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {

                if (isLoading) return;

                if (!nextOpen) {
                    closeDialog();
                } else {
                    onOpenChange(true);
                }

            }}
        >

            <DialogContent
                className="sm:max-w-[460px]"
                showCloseButton={!isLoading}
                onEscapeKeyDown={(event) => {
                    if (isLoading) event.preventDefault();
                }}
                onInteractOutside={(event) => {
                    if (isLoading) event.preventDefault();
                }}
            >

                <DialogHeader>

                    <div className="flex items-center gap-3">

                        <div className="
                            flex size-10 items-center
                            justify-center rounded-md
                            bg-primary/10 text-primary
                        ">

                            <Building2 className="size-5" />

                        </div>

                        <div>

                            <DialogTitle>
                                Create Organization
                            </DialogTitle>

                            <DialogDescription className="mt-1">

                                Configure workspace name and credentials.

                            </DialogDescription>

                        </div>

                    </div>

                </DialogHeader>

                <form
                    onSubmit={handleSubmit(onSubmit)}
                    className="space-y-5"
                >

                    {/* Organization Name */}

                    <div className="space-y-2">

                        <Label htmlFor="organizationName">
                            Organization Name
                        </Label>

                        <Input
                            id="organizationName"
                            placeholder="Enter organization name"
                            disabled={isLoading}
                            autoComplete="off"
                            {...register("organizationName")}
                        />

                        {errors.organizationName && (

                            <p className="text-xs text-destructive">

                                {errors.organizationName.message}

                            </p>

                        )}

                        <p className="text-xs text-muted-foreground">

                            Display name for your Instabox workspace.

                        </p>

                    </div>

                    {/* API Key */}

                    <div className="space-y-2">

                        <Label htmlFor="organizationApiKey">
                            API Key
                        </Label>

                        <div className="relative">

                            <Input
                                id="organizationApiKey"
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
                                className="
                                    absolute right-1 top-1/2
                                    size-7 -translate-y-1/2
                                    text-muted-foreground
                                "
                                aria-label={
                                    showApiKey
                                        ? "Hide API key"
                                        : "Show API key"
                                }
                                onClick={() =>
                                    setShowApiKey((previous) => !previous)
                                }
                            >

                                {showApiKey
                                    ? <EyeOff className="size-4" />
                                    : <Eye className="size-4" />}

                            </Button>

                        </div>

                        {errors.apiKey && (

                            <p className="text-xs text-destructive">

                                {errors.apiKey.message}

                            </p>

                        )}

                        <p className="text-xs text-muted-foreground">

                            Used to authenticate Instabox workspace requests.

                        </p>

                    </div>

                    <DialogFooter className="border-t pt-4">

                        <Button
                            type="button"
                            variant="outline"
                            disabled={isLoading}
                            onClick={closeDialog}
                        >

                            Cancel

                        </Button>

                        <Button
                            type="submit"
                            disabled={isLoading}
                        >

                            {isLoading
                                ? <Loader2 className="size-4 animate-spin" />
                                : <Plus className="size-4" />}

                            Create Organization

                        </Button>

                    </DialogFooter>

                </form>

            </DialogContent>

        </Dialog>

    );

}