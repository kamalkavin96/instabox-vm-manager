import { useEffect } from "react";

import { useForm, Controller } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import { Loader2 } from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

import {

    Dialog,

    DialogContent,

    DialogHeader,

    DialogTitle,

    DialogDescription,

    DialogFooter,

} from "@/components/ui/dialog";

import {

    useCreateCloudflareMeshNodeMutation,

    useUpdateCloudflareMeshNodeMutation,

} from "../api/cloudflareMeshApi";

import {

    meshNodeSchema,

    type MeshNodeFormValues,

} from "../schemas/mesh.schema";

import type {
    CloudflareMeshNode,
} from "../types/mesh.types";

import {
    getErrorMessage,
} from "../../accounts/utils/account.utils";

interface Props {

    accountId: string;

    node?: CloudflareMeshNode;

    open: boolean;

    onOpenChange: (open: boolean) => void;
}

export function MeshNodeFormModal({

    accountId,

    node,

    open,

    onOpenChange,

}: Props) {

    const [createNode, createState] =
        useCreateCloudflareMeshNodeMutation();

    const [updateNode, updateState] =
        useUpdateCloudflareMeshNodeMutation();

    const loading =
        createState.isLoading || updateState.isLoading;

    const {

        register,

        control,

        reset,

        handleSubmit,

        formState: { errors },

    } = useForm<MeshNodeFormValues>({

        resolver: zodResolver(meshNodeSchema),

        defaultValues: {

            name: "",

            ha: false,

        },

    });

    useEffect(() => {

        if (open) {

            reset({

                name: node?.name ?? "",

                ha: false,

            });
        }

    }, [open, node?.name, reset]);

    const submit = async (
        values: MeshNodeFormValues
    ) => {

        try {

            if (node) {

                await updateNode({

                    accountId,

                    nodeId: node.nodeId,

                    body: {
                        name: values.name,
                    },

                }).unwrap();

            } else {

                await createNode({

                    accountId,

                    body: values,

                }).unwrap();

            }

            toast.success(
                node
                    ? "Mesh node updated"
                    : "Mesh node created"
            );

            onOpenChange(false);

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Mesh operation failed"
                )
            );
        }
    };

    return (

        <Dialog
            open={open}
            onOpenChange={value => {

                if (!loading) onOpenChange(value);

            }}
        >

            <DialogContent>

                <DialogHeader>

                    <DialogTitle>

                        {node ? "Rename Mesh Node" : "Create Mesh Node"}

                    </DialogTitle>

                    <DialogDescription>

                        Manage a private network participant.

                    </DialogDescription>

                </DialogHeader>

                <form
                    className="space-y-5"
                    onSubmit={handleSubmit(submit)}
                >

                    <div className="space-y-2">

                        <Label htmlFor="mesh-name">

                            Node Name

                        </Label>

                        <Input
                            id="mesh-name"
                            placeholder="instabox-vm-1"
                            disabled={loading}
                            {...register("name")}
                        />

                        {errors.name && (

                            <p className="text-xs text-destructive">

                                {errors.name.message}

                            </p>

                        )}

                    </div>

                    {!node && (

                        <div className="flex items-center justify-between rounded-lg border p-4">

                            <div>

                                <p className="font-medium">

                                    High Availability

                                </p>

                                <p className="text-xs text-muted-foreground">

                                    Allow redundant Mesh replicas.

                                </p>

                            </div>

                            <Controller
                                control={control}
                                name="ha"
                                render={({ field }) => (

                                    <Switch
                                        checked={field.value}
                                        disabled={loading}
                                        onCheckedChange={field.onChange}
                                    />

                                )}
                            />

                        </div>

                    )}

                    <DialogFooter>

                        <Button
                            type="button"
                            variant="outline"
                            disabled={loading}
                            onClick={() => onOpenChange(false)}
                        >

                            Cancel

                        </Button>

                        <Button
                            type="submit"
                            disabled={loading}
                        >

                            {loading && (

                                <Loader2 className="size-4 animate-spin" />

                            )}

                            {node ? "Save Changes" : "Create Node"}

                        </Button>

                    </DialogFooter>

                </form>

            </DialogContent>

        </Dialog>

    );
}