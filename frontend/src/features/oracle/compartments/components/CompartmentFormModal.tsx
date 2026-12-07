import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    compartmentSchema,
    type CompartmentFormValues,
} from "../schemas/compartment.schema";

import {
    useGetOracleCompartmentsByTenancyQuery,
    useCreateOracleCompartmentMutation,
    useUpdateOracleCompartmentMutation,
} from "../api/oracleCompartmentApi";

import type {
    OracleCompartment,
} from "../types/compartment.types";

import {
    getCompartmentPath,
    getErrorMessage,
} from "../utils/compartment.utils";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    tenancyId: string;
    compartment?: OracleCompartment;
    parentCompartmentId?: string;
}

export default function CompartmentFormModal({
    open,
    onOpenChange,
    tenancyId,
    compartment,
    parentCompartmentId,
}: Props) {

    const isEdit = Boolean(compartment);

    const [tags, setTags] = useState("{}");

    const [definedTags, setDefinedTags] = useState("{}");

    const { currentData: compartments = [] } =
        useGetOracleCompartmentsByTenancyQuery(
            tenancyId,
            { skip: !tenancyId || !open },
        );

    const [create, { isLoading: creating }] =
        useCreateOracleCompartmentMutation();

    const [update, { isLoading: updating }] =
        useUpdateOracleCompartmentMutation();

    const {
        register,
        reset,
        watch,
        setValue,
        handleSubmit,
        formState: { errors },
    } = useForm<CompartmentFormValues>({
        resolver: zodResolver(compartmentSchema),

        defaultValues: {
            parentCompartmentId: tenancyId,
            name: "",
            description: "",
        },
    });

    useEffect(() => {

        if (!open) return;

        reset({
            parentCompartmentId:
                compartment?.parentCompartmentId ??
                parentCompartmentId ??
                tenancyId,

            name: compartment?.name ?? "",

            description: compartment?.description ?? "",
        });

        setTags(
            JSON.stringify(
                compartment?.freeformTags ?? {},
                null,
                2,
            ),
        );

        setDefinedTags(
            JSON.stringify(
                compartment?.definedTags ?? {},
                null,
                2,
            ),
        );

    }, [
        open,
        compartment,
        parentCompartmentId,
        tenancyId,
        reset,
    ]);

    const busy = creating || updating;

    const parents = compartments.filter(
        (item) =>
            !item.rootCompartment &&
            item.lifecycleState === "ACTIVE",
    );

    const onSubmit = handleSubmit(async (values) => {

        try {

            const freeformTags: unknown = JSON.parse(tags);

            if (
                !freeformTags ||
                typeof freeformTags !== "object" ||
                Array.isArray(freeformTags) ||
                Object.values(freeformTags).some(
                    (value) => typeof value !== "string",
                )
            ) {

                throw new Error(
                    "Free-form tags must be a JSON object with string values",
                );
            }

            const parsedDefinedTags: unknown =
                JSON.parse(definedTags);

            if (
                !parsedDefinedTags ||
                typeof parsedDefinedTags !== "object" ||
                Array.isArray(parsedDefinedTags) ||
                Object.values(parsedDefinedTags).some(
                    (value) =>
                        !value ||
                        typeof value !== "object" ||
                        Array.isArray(value),
                )
            ) {

                throw new Error(
                    "Defined tags must contain namespace objects",
                );
            }

            const body = {
                name: values.name,
                description: values.description,

                freeformTags:
                    freeformTags as Record<string, string>,

                definedTags:
                    parsedDefinedTags as Record<
                        string,
                        Record<string, unknown>
                    >,
            };

            if (compartment) {

                await update({
                    tenancyId,
                    compartmentId: compartment.compartmentId,
                    body,
                }).unwrap();

                toast.success("Compartment updated");

            } else {

                await create({
                    tenancyId,

                    body: {
                        ...body,
                        parentCompartmentId:
                            values.parentCompartmentId,
                    },
                }).unwrap();

                toast.success("Compartment created");
            }

            onOpenChange(false);

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Unable to save compartment"),
            );
        }
    });

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                if (!busy) onOpenChange(value);
            }}
        >
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">

                <DialogHeader>

                    <DialogTitle>
                        {isEdit
                            ? "Edit Compartment"
                            : "Create Compartment"}
                    </DialogTitle>

                    <DialogDescription>
                        Configure an Oracle Cloud resource compartment.
                    </DialogDescription>

                </DialogHeader>

                <form
                    onSubmit={onSubmit}
                    className="space-y-5"
                >

                    <fieldset
                        disabled={busy}
                        className="space-y-4"
                    >

                        {!isEdit && (

                            <div className="space-y-2">

                                <Label>Parent Compartment</Label>

                                <Select
                                    value={watch("parentCompartmentId")}
                                    disabled={busy}
                                    onValueChange={(value) =>
                                        setValue(
                                            "parentCompartmentId",
                                            value,
                                            { shouldValidate: true },
                                        )
                                    }
                                >

                                    <SelectTrigger className="w-full">
                                        <SelectValue />
                                    </SelectTrigger>

                                    <SelectContent>

                                        <SelectItem value={tenancyId}>
                                            Root Compartment
                                        </SelectItem>

                                        {parents.map((item) => (

                                            <SelectItem
                                                key={item.compartmentId}
                                                value={item.compartmentId}
                                            >
                                                {getCompartmentPath(
                                                    item,
                                                    compartments,
                                                )}
                                            </SelectItem>

                                        ))}

                                    </SelectContent>

                                </Select>

                                <p className="text-xs text-destructive">
                                    {errors.parentCompartmentId?.message}
                                </p>

                            </div>

                        )}

                        <div className="space-y-2">

                            <Label htmlFor="compartment-name">
                                Name
                            </Label>

                            <Input
                                id="compartment-name"
                                placeholder="Development"
                                {...register("name")}
                            />

                            <p className="text-xs text-destructive">
                                {errors.name?.message}
                            </p>

                        </div>

                        <div className="space-y-2">

                            <Label htmlFor="compartment-description">
                                Description
                            </Label>

                            <Textarea
                                id="compartment-description"
                                rows={3}
                                {...register("description")}
                            />

                            <p className="text-xs text-destructive">
                                {errors.description?.message}
                            </p>

                        </div>

                        <div className="space-y-2">

                            <Label>Free-form Tags (JSON)</Label>

                            <Textarea
                                rows={4}
                                value={tags}
                                className="font-mono text-xs"
                                onChange={(event) =>
                                    setTags(event.target.value)
                                }
                            />

                        </div>

                        <div className="space-y-2">

                            <Label>Defined Tags (JSON)</Label>

                            <Textarea
                                rows={4}
                                value={definedTags}
                                className="font-mono text-xs"
                                onChange={(event) =>
                                    setDefinedTags(event.target.value)
                                }
                            />

                        </div>

                    </fieldset>

                    <DialogFooter>

                        <Button
                            type="button"
                            variant="outline"
                            disabled={busy}
                            onClick={() => onOpenChange(false)}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="submit"
                            disabled={busy}
                        >
                            {busy && (
                                <Loader2 className="size-4 animate-spin" />
                            )}

                            {isEdit ? "Update" : "Create Compartment"}
                        </Button>

                    </DialogFooter>

                </form>

            </DialogContent>
        </Dialog>
    );
}