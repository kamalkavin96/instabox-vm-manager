import { useEffect, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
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

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    useGetOracleCompartmentsByTenancyQuery,
    useMoveOracleCompartmentMutation,
} from "../api/oracleCompartmentApi";

import type {
    OracleCompartment,
} from "../types/compartment.types";

import {
    getDescendantIds,
    getCompartmentPath,
    getErrorMessage,
} from "../utils/compartment.utils";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    compartment: OracleCompartment;
}

export default function MoveCompartmentModal({
    open,
    onOpenChange,
    compartment,
}: Props) {

    const [targetId, setTargetId] = useState("");

    const { currentData: compartments = [] } =
        useGetOracleCompartmentsByTenancyQuery(
            compartment.tenancyId,
            { skip: !open },
        );

    const [move, { isLoading }] =
        useMoveOracleCompartmentMutation();

    useEffect(() => {
        setTargetId("");
    }, [open, compartment.compartmentId]);

    const excludedIds = getDescendantIds(
        compartment.compartmentId,
        compartments,
    );

    const targets = compartments.filter(
        (item) =>
            item.lifecycleState === "ACTIVE" &&
            !excludedIds.has(item.compartmentId) &&
            item.compartmentId !== compartment.parentCompartmentId,
    );

    async function handleMove() {

        if (!targetId) return;

        try {

            const result = await move({
                tenancyId: compartment.tenancyId,
                compartmentId: compartment.compartmentId,

                body: {
                    targetCompartmentId: targetId,
                },
            }).unwrap();

            toast.success("Compartment move accepted", {
                description: result.workRequestId
                    ? `Work request: ${result.workRequestId}`
                    : "Synchronize after OCI completes the operation.",
            });

            onOpenChange(false);

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Move failed"),
            );
        }
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                if (!isLoading) onOpenChange(value);
            }}
        >
            <DialogContent>

                <DialogHeader>

                    <DialogTitle>
                        Move Compartment
                    </DialogTitle>

                    <DialogDescription>
                        Move {compartment.name} to another parent
                        compartment. This can affect inherited IAM policies.
                    </DialogDescription>

                </DialogHeader>

                <Select
                    value={targetId}
                    onValueChange={setTargetId}
                    disabled={isLoading}
                >

                    <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select target compartment" />
                    </SelectTrigger>

                    <SelectContent>

                        {targets.map((item) => (

                            <SelectItem
                                key={item.compartmentId}
                                value={item.compartmentId}
                            >
                                {getCompartmentPath(item, compartments)}
                            </SelectItem>

                        ))}

                    </SelectContent>

                </Select>

                {targets.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                        No valid destination compartments available.
                        Synchronize your tenancy first.
                    </p>
                )}

                <DialogFooter>

                    <Button
                        variant="outline"
                        disabled={isLoading}
                        onClick={() => onOpenChange(false)}
                    >
                        Cancel
                    </Button>

                    <Button
                        disabled={!targetId || isLoading}
                        onClick={() => void handleMove()}
                    >
                        {isLoading
                            ? <Loader2 className="size-4 animate-spin" />
                            : <ArrowRight className="size-4" />}

                        Move Compartment
                    </Button>

                </DialogFooter>

            </DialogContent>
        </Dialog>
    );
}