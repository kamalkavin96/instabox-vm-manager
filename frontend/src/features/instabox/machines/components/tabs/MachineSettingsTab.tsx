import { useState } from "react";

import { useNavigate } from "react-router-dom";

import {
    Trash2,
    Settings,
    AlertTriangle,
    Loader2,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import AppCopyButton from "@/components/common/AppCopyButton";

import type { Machine } from "../../types/machine.types";

import {
    useDeleteWorkspaceMachineMutation,
} from "../../services/machineWorkspaceApi";

import {
    Panel,
    Modal,
    Field,
    inputClass,
} from "./WorkspaceShared";
import MachineConnectionCard from "./MachineConnectionCard";

interface Props {
    machine: Machine;
}

export default function MachineSettingsTab({
    machine,
}: Readonly<Props>) {

    const navigate = useNavigate();

    const [open, setOpen] = useState(false);

    const [confirmation, setConfirmation] = useState("");

    const [deleteMachine, { isLoading }] =
        useDeleteWorkspaceMachineMutation();

    const canDelete =
        Boolean(machine.machineId) &&
        confirmation === machine.machineId &&
        !isLoading;

    const handleDelete = async () => {

        if (!canDelete) return;

        try {
            await deleteMachine(machine.machineId).unwrap();

            toast.success("Machine deleted successfully");

            navigate("/instabox/machines", {
                replace: true,
            });

        } catch {
            toast.error("Failed to delete machine");
        }
    };

    return (
        <div className="space-y-4">

            {/* General Settings */}

            <Panel title="General Settings">

                <div className="flex items-start gap-3">

                    <div className="
                        flex size-9 items-center justify-center
                        rounded-md bg-muted
                    ">
                        <Settings className="size-5 text-muted-foreground" />
                    </div>

                    <div className="min-w-0 flex-1">

                        <dl className="grid gap-3 text-sm sm:grid-cols-2">

                            <div>
                                <dt className="text-xs text-muted-foreground">
                                    Machine Name
                                </dt>

                                <dd className="mt-1 font-medium">
                                    {machine.name || "-"}
                                </dd>
                            </div>

                            <div>
                                <dt className="text-xs text-muted-foreground">
                                    Internal ID
                                </dt>

                                <dd className="mt-1 font-mono">
                                    {machine.id}
                                </dd>
                            </div>

                            <div className="sm:col-span-2">

                                <dt className="text-xs text-muted-foreground">
                                    Machine ID
                                </dt>

                                <dd className="mt-1 flex items-center gap-1">

                                    <span className="break-all font-mono text-xs">
                                        {machine.machineId}
                                    </span>

                                    <AppCopyButton
                                        value={machine.machineId}
                                        label="Machine ID"
                                    />

                                </dd>

                            </div>

                        </dl>

                    </div>

                </div>

            </Panel>



            <div className="space-y-3">

                <div className="grid gap-3 lg:grid-cols-2">

                    <MachineConnectionCard
                        machineId={machine.machineId}
                        machineName={machine.name}
                        kind="ssh"
                    />

                    <MachineConnectionCard
                        machineId={machine.machineId}
                        machineName={machine.name}
                        kind="sftp"
                    />

                </div>

            </div>


            {/* Danger Zone */}

            <section className="
                overflow-hidden rounded-md
                border border-destructive/30 bg-card
            ">

                <header className="
                    flex items-center gap-2 border-b
                    border-destructive/20
                    bg-destructive/5 px-3 py-2
                ">

                    <AlertTriangle className="size-4 text-destructive" />

                    <h2 className="text-sm font-semibold text-destructive">
                        Danger Zone
                    </h2>

                </header>

                <div className="
                    flex flex-wrap items-center
                    justify-between gap-4 p-4
                ">

                    <div>

                        <h3 className="text-sm font-semibold">
                            Delete Machine
                        </h3>

                        <p className="mt-1 text-xs text-muted-foreground">
                            Delete this machine through the backend.
                            This action may be irreversible.
                        </p>

                    </div>

                    <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => {
                            setConfirmation("");
                            setOpen(true);
                        }}
                    >
                        <Trash2 className="size-4" />
                        Delete Machine
                    </Button>

                </div>

            </section>

            {/* Delete confirmation */}

            <Modal
                title="Delete Machine"
                open={open}
                onClose={() => {
                    if (!isLoading) setOpen(false);
                }}
            >

                <div className="space-y-4">

                    <div className="
                        flex items-start gap-3 rounded-md
                        border border-destructive/20
                        bg-destructive/5 p-3
                    ">

                        <AlertTriangle className="
                            size-5 shrink-0 text-destructive
                        " />

                        <div>

                            <p className="text-sm font-semibold text-destructive">
                                Confirm permanent deletion
                            </p>

                            <p className="mt-1 text-xs text-muted-foreground">
                                You are requesting deletion of
                                {" "}{machine.name || machine.machineId}.
                                Verify the machine before continuing.
                            </p>

                        </div>

                    </div>

                    <div className="space-y-1">

                        <p className="text-xs text-muted-foreground">
                            Type the following Machine ID to confirm:
                        </p>

                        <div className="
                            flex items-center gap-2 rounded-md
                            border bg-muted/30 p-2
                        ">

                            <code className="min-w-0 flex-1 break-all text-xs">
                                {machine.machineId}
                            </code>

                            <AppCopyButton
                                value={machine.machineId}
                                label="Machine ID"
                            />

                        </div>

                    </div>

                    <Field label="Confirm Machine ID">

                        <input
                            className={inputClass}
                            placeholder="Enter machine ID"
                            value={confirmation}
                            disabled={isLoading}
                            onChange={(event) =>
                                setConfirmation(event.target.value)
                            }
                        />

                    </Field>

                    <div className="flex justify-end gap-2">

                        <Button
                            variant="outline"
                            disabled={isLoading}
                            onClick={() => setOpen(false)}
                        >
                            Cancel
                        </Button>

                        <Button
                            variant="destructive"
                            disabled={!canDelete}
                            onClick={() => void handleDelete()}
                        >

                            {isLoading ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : (
                                <Trash2 className="size-4" />
                            )}

                            {isLoading
                                ? "Deleting..."
                                : "Confirm Deletion"}

                        </Button>

                    </div>

                </div>

            </Modal>


        </div>
    );
}