import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

import {
    useUpdateOracleInstanceMutation,
} from "../api/oracleInstanceApi";

import type {
    OracleInstance,
    InstanceUpdateRequest,
} from "../types/instance.types";

import {
    getErrorMessage,
} from "../../tenancies/utils/tenancy.utils";

interface Props {
    instance: OracleInstance;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export default function EditInstanceModal({
    instance,
    open,
    onOpenChange,
}: Props) {

    const [name, setName] = useState("");
    const [shape, setShape] = useState("");
    const [ocpus, setOcpus] = useState("");
    const [memory, setMemory] = useState("");

    const [update, { isLoading }] =
        useUpdateOracleInstanceMutation();

    useEffect(() => {

        if (!open) return;

        setName(instance.displayName);
        setShape(instance.shape);
        setOcpus(String(instance.ocpus ?? ""));
        setMemory(String(instance.memoryInGBs ?? ""));

    }, [open, instance]);

    async function handleSave() {

        const body: InstanceUpdateRequest = {};

        if (!name.trim() || !shape.trim()) {

            toast.error("Name and shape are required");
            return;
        }

        if (name.trim() !== instance.displayName) {

            body.displayName = name.trim();
        }

        if (shape.trim() !== instance.shape) {

            body.shape = shape.trim();
        }

        const resize =
            Number(ocpus) !== instance.ocpus ||
            Number(memory) !== instance.memoryInGBs;

        if (resize) {

            if (!Number.isFinite(Number(ocpus)) ||
                !Number.isFinite(Number(memory)) ||
                Number(ocpus) <= 0 ||
                Number(memory) <= 0) {

                toast.error("Invalid CPU or memory configuration");
                return;
            }

            body.ocpus = Number(ocpus);
            body.memoryInGBs = Number(memory);
        }

        if (Object.keys(body).length === 0) {

            onOpenChange(false);
            return;
        }

        if (resize || body.shape) {

            if (!window.confirm(
                "Changing compute hardware may reboot the instance and change charges. Continue?",
            )) return;
        }

        try {

            await update({
                tenancyId: instance.tenancyId,
                instanceId: instance.instanceId,
                body,
            }).unwrap();

            toast.success("Instance updated");

            onOpenChange(false);

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Update failed"),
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

                    <DialogTitle>Edit Compute Instance</DialogTitle>

                    <DialogDescription>
                        Hardware changes may restart your virtual machine.
                        CPU and memory resizing requires a compatible shape.
                    </DialogDescription>

                </DialogHeader>

                <fieldset
                    disabled={isLoading}
                    className="space-y-4"
                >

                    <Label>Instance Name</Label>

                    <Input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />

                    <Label>Shape</Label>

                    <Input
                        value={shape}
                        onChange={(e) => setShape(e.target.value)}
                    />

                    <Label>OCPUs</Label>

                    <Input
                        type="number"
                        step="any"
                        value={ocpus}
                        onChange={(e) => setOcpus(e.target.value)}
                    />

                    <Label>Memory (GB)</Label>

                    <Input
                        type="number"
                        step="any"
                        value={memory}
                        onChange={(e) => setMemory(e.target.value)}
                    />

                </fieldset>

                <DialogFooter>

                    <Button
                        variant="outline"
                        disabled={isLoading}
                        onClick={() => onOpenChange(false)}
                    >
                        Cancel
                    </Button>

                    <Button
                        disabled={isLoading}
                        onClick={() => void handleSave()}
                    >
                        {isLoading ? "Updating..." : "Save Changes"}
                    </Button>

                </DialogFooter>

            </DialogContent>

        </Dialog>
    );
}