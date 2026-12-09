import { useState, type ReactNode } from "react";

import { useNavigate } from "react-router-dom";

import {
    Trash2,
    Settings,
    AlertTriangle,
    Loader2,
    Pencil,
    Check,
    Server,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import AppCopyButton from "@/components/common/AppCopyButton";

import type { Machine } from "../../types/machine.types";

import {
    useDeleteWorkspaceMachineMutation,
    useRenameWorkspaceMachineMutation,
} from "../../services/machineWorkspaceApi";

import {
    Panel,
    Modal,
    Field,
    inputClass,
} from "./WorkspaceShared";

import MachineConnectionCard from "./MachineConnectionCard";

// ###################################################
// Types
// ###################################################

interface Props {
    machine: Machine;
}

interface SettingRowProps {
    label: string;
    description?: string;
    children: ReactNode;
}

// ###################################################
// Reusable Setting Row
// ###################################################

function SettingRow({
    label,
    description,
    children,
}: Readonly<SettingRowProps>) {

    return (
        <div className="
            grid min-w-0 gap-2
            border-b border-border/60
            py-3 last:border-b-0
            sm:grid-cols-[minmax(140px,1fr)_minmax(0,2fr)]
            sm:items-center sm:gap-4
        ">

            <div className="min-w-0">

                <dt className="text-sm font-medium">
                    {label}
                </dt>

                {description && (

                    <dd className="
                        mt-0.5 text-xs text-muted-foreground
                    ">
                        {description}
                    </dd>

                )}

            </div>

            <dd className="min-w-0">
                {children}
            </dd>

        </div>
    );
}

// ###################################################
// Read-only Setting Value
// ###################################################

interface ReadOnlyValueProps {
    value?: string | number | null;
    label: string;
    copyable?: boolean;
    monospace?: boolean;
}

function ReadOnlyValue({
    value,
    label,
    copyable = false,
    monospace = false,
}: Readonly<ReadOnlyValueProps>) {

    const hasValue =
        value != null && String(value).length > 0;

    const displayValue =
        hasValue ? String(value) : "-";

    return (
        <div className="
            flex min-h-9 min-w-0 items-center
            justify-between gap-2 rounded-md
            border border-border/60
            bg-muted/30 px-3 py-1
        ">

            <span className={`
                min-w-0 break-all text-sm
                ${monospace ? "font-mono text-xs" : "font-medium"}
                ${hasValue ? "" : "text-muted-foreground"}
            `}>

                {displayValue}

            </span>

            {copyable && hasValue && (

                <div className="shrink-0">

                    <AppCopyButton
                        value={displayValue}
                        label={label}
                    />

                </div>

            )}

        </div>
    );
}

// ###################################################
// Editable Setting Value
// ###################################################

interface EditableValueProps {
    value?: string | null;
    label: string;
    disabled?: boolean;
    loading?: boolean;
    onEdit: () => void;
}

function EditableValue({
    value,
    label,
    disabled = false,
    loading = false,
    onEdit,
}: Readonly<EditableValueProps>) {

    return (
        <button
            type="button"
            onClick={onEdit}
            disabled={disabled || loading}
            aria-label={`Edit ${label}`}
            aria-busy={loading}
            title={`Edit ${label}`}
            className="
                group flex min-h-9 w-full min-w-0
                items-center justify-between gap-3
                rounded-md border border-border
                bg-background px-3 py-2
                text-left transition-colors
                hover:border-primary/50
                hover:bg-primary/5
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-ring/30
                disabled:cursor-not-allowed
                disabled:opacity-50
                cursor-pointer
            "
        >

            <span className="
                min-w-0 flex-1 break-all
                text-sm font-medium
            ">
                {value || "Unnamed Machine"}
            </span>

            <span className="
                flex shrink-0 items-center gap-1.5
                text-muted-foreground
                transition-colors
                group-hover:text-primary
            ">

                {loading ? (

                    <Loader2 className="size-3.5 animate-spin" />

                ) : (

                    <Pencil className="size-3.5" />

                )}

                <span className="text-xs font-medium">
                    {loading ? "Saving..." : "Edit"}
                </span>

            </span>

        </button>
    );
}

// ###################################################
// Machine Settings Tab
// ###################################################

export default function MachineSettingsTab({
    machine,
}: Readonly<Props>) {

    const navigate = useNavigate();

    // ###################################################
    // State
    // ###################################################

    const [deleteOpen, setDeleteOpen] = useState(false);

    const [renameOpen, setRenameOpen] = useState(false);

    const [confirmation, setConfirmation] = useState("");

    const [machineName, setMachineName] = useState("");

    // ###################################################
    // Mutations
    // ###################################################

    const [deleteMachine, { isLoading: isDeleting }] =
        useDeleteWorkspaceMachineMutation();

    const [renameMachine, { isLoading: isRenaming }] =
        useRenameWorkspaceMachineMutation();

    const isBusy = isDeleting || isRenaming;

    // ###################################################
    // Validation
    // ###################################################

    const canDelete =
        Boolean(machine.machineId) &&
        confirmation === machine.machineId &&
        !isBusy;

    const canRename =
        Boolean(machine.machineId) &&
        machineName.trim().length > 0 &&
        machineName.trim() !== (machine.name ?? "") &&
        !isBusy;

    // ###################################################
    // Rename Machine
    // ###################################################

    const handleOpenRename = () => {

        if (isBusy) return;

        setMachineName(machine.name ?? "");

        setRenameOpen(true);
    };

    const handleCloseRename = () => {

        if (isRenaming) return;

        setRenameOpen(false);
    };

    const handleRename = async () => {

        if (!canRename) return;

        try {

            await renameMachine({
                id: machine.machineId,
                name: machineName.trim(),
            }).unwrap();

            setRenameOpen(false);

            toast.success("Machine renamed successfully");

        } catch {

            toast.error("Failed to rename machine");
        }
    };

    // ###################################################
    // Delete Machine
    // ###################################################

    const handleOpenDelete = () => {

        if (isBusy) return;

        setConfirmation("");

        setDeleteOpen(true);
    };

    const handleCloseDelete = () => {

        if (isDeleting) return;

        setDeleteOpen(false);
    };

    const handleDelete = async () => {

        if (!canDelete) return;

        try {

            await deleteMachine(machine.machineId).unwrap();

            setDeleteOpen(false);

            toast.success("Machine deleted successfully");

            navigate("/instabox/machines", {
                replace: true,
            });

        } catch {

            toast.error("Failed to delete machine");
        }
    };

    // ###################################################
    // View
    // ###################################################

    return (
        <div className="min-w-0 space-y-4">

            {/* ###################################################
                General Settings
            ################################################### */}

            <Panel
                title="General Settings"
                actions={
                    <Settings className="
                        size-4 text-muted-foreground
                    " />
                }
            >

                <dl className="min-w-0">

                    <SettingRow
                        label="Machine Name"
                        description="Display name of the machine."
                    >

                        <EditableValue
                            value={machine.name}
                            label="machine name"
                            disabled={isBusy}
                            loading={isRenaming}
                            onEdit={handleOpenRename}
                        />

                    </SettingRow>

                    <SettingRow
                        label="Internal ID"
                        description="Local database identifier."
                    >

                        <ReadOnlyValue
                            value={machine.id}
                            label="Internal ID"
                            copyable
                            monospace
                        />

                    </SettingRow>

                    <SettingRow
                        label="Machine ID"
                        description="Unique Instabox machine identifier."
                    >

                        <ReadOnlyValue
                            value={machine.machineId}
                            label="Machine ID"
                            copyable
                            monospace
                        />

                    </SettingRow>

                </dl>

            </Panel>

            {/* ###################################################
                Connection Settings
            ################################################### */}

            <section className="min-w-0 space-y-3">

                <div>

                    <h2 className="text-sm font-semibold">
                        Connection Settings
                    </h2>

                    <p className="mt-0.5 text-xs text-muted-foreground">
                        Manage SSH and SFTP access to this machine.
                    </p>

                </div>

                <div className="
                    grid min-w-0 items-start
                    gap-3 lg:grid-cols-2
                ">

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

            </section>

            {/* ###################################################
                Danger Zone
            ################################################### */}

            <section className="
                min-w-0 overflow-hidden rounded-md
                border border-destructive/30 bg-card
            ">

                <header className="
                    flex items-center gap-2
                    border-b border-destructive/20
                    bg-destructive/5 px-4 py-2.5
                ">

                    <AlertTriangle className="
                        size-4 text-destructive
                    " />

                    <h2 className="
                        text-sm font-semibold text-destructive
                    ">
                        Danger Zone
                    </h2>

                </header>

                <div className="
                    flex flex-col gap-3 p-4
                    sm:flex-row sm:items-center
                    sm:justify-between
                ">

                    <div className="min-w-0">

                        <h3 className="text-sm font-medium">
                            Delete Machine
                        </h3>

                        <p className="
                            mt-1 text-xs leading-relaxed
                            text-muted-foreground
                        ">
                            Remove this machine from Cloud Manager
                            and revoke its managed connection tokens.
                        </p>

                    </div>

                    <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        className="shrink-0 self-start sm:self-auto"
                        disabled={isBusy}
                        onClick={handleOpenDelete}
                    >

                        <Trash2 className="size-3.5" />

                        Delete Machine

                    </Button>

                </div>

            </section>

            {/* ###################################################
                Rename Machine Modal
            ################################################### */}

            <Modal
                title="Rename Machine"
                open={renameOpen}
                onClose={handleCloseRename}
            >

                <form
                    className="space-y-4"
                    onSubmit={(event) => {

                        event.preventDefault();

                        void handleRename();
                    }}
                >

                    {/* Machine Summary */}

                    <div className="
                        flex min-w-0 items-center gap-3
                        rounded-md border border-border
                        bg-muted/30 p-3
                    ">

                        <div className="
                            flex size-9 shrink-0 items-center
                            justify-center rounded-md
                            bg-primary/10 text-primary
                        ">

                            <Server className="size-4" />

                        </div>

                        <div className="min-w-0 flex-1">

                            <p className="
                                break-all text-sm font-medium
                            ">
                                {machine.name || "Unnamed Machine"}
                            </p>

                            <p className="
                                mt-0.5 break-all font-mono
                                text-xs text-muted-foreground
                            ">
                                {machine.machineId}
                            </p>

                        </div>

                    </div>

                    {/* New Machine Name */}

                    <Field label="New Machine Name">

                        <input
                            type="text"
                            className={inputClass}
                            placeholder="Enter machine name"
                            value={machineName}
                            disabled={isRenaming}
                            autoFocus
                            required
                            onChange={(event) =>
                                setMachineName(event.target.value)
                            }
                        />

                    </Field>

                    <p className="
                        text-xs leading-relaxed
                        text-muted-foreground
                    ">
                        Renaming does not change the machine ID
                        or existing connection configurations.
                    </p>

                    {/* Actions */}

                    <div className="
                        flex justify-end gap-2
                        border-t border-border pt-3
                    ">

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isRenaming}
                            onClick={handleCloseRename}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="submit"
                            size="sm"
                            disabled={!canRename}
                        >

                            {isRenaming ? (

                                <Loader2 className="
                                    size-3.5 animate-spin
                                " />

                            ) : (

                                <Check className="size-3.5" />

                            )}

                            {isRenaming
                                ? "Renaming..."
                                : "Save Changes"}

                        </Button>

                    </div>

                </form>

            </Modal>

            {/* ###################################################
                Delete Machine Modal
            ################################################### */}

            <Modal
                title="Delete Machine"
                open={deleteOpen}
                onClose={handleCloseDelete}
            >

                <form
                    className="space-y-4"
                    onSubmit={(event) => {

                        event.preventDefault();

                        void handleDelete();
                    }}
                >

                    {/* Warning */}

                    <div className="
                        flex items-start gap-3 rounded-md
                        border border-destructive/20
                        bg-destructive/5 p-3
                    ">

                        <AlertTriangle className="
                            size-5 shrink-0 text-destructive
                        " />

                        <div className="min-w-0">

                            <p className="
                                text-sm font-semibold
                                text-destructive
                            ">
                                Confirm permanent deletion
                            </p>

                            <p className="
                                mt-1 text-xs leading-relaxed
                                text-muted-foreground
                            ">
                                You are removing
                                {" "}
                                <span className="
                                    font-semibold text-foreground
                                ">
                                    {machine.name || machine.machineId}
                                </span>
                                {" "}
                                from Cloud Manager. Its managed
                                connection tokens will be revoked.
                            </p>

                        </div>

                    </div>

                    {/* Machine ID */}

                    <div className="space-y-1.5">

                        <p className="text-xs text-muted-foreground">
                            Copy the machine ID below to confirm.
                        </p>

                        <ReadOnlyValue
                            value={machine.machineId}
                            label="Machine ID"
                            copyable
                            monospace
                        />

                    </div>

                    {/* Confirmation Input */}

                    <Field label="Confirm Machine ID">

                        <input
                            type="text"
                            className={inputClass}
                            placeholder="Enter machine ID"
                            value={confirmation}
                            disabled={isDeleting}
                            autoComplete="off"
                            required
                            onChange={(event) =>
                                setConfirmation(event.target.value)
                            }
                        />

                    </Field>

                    {/* Actions */}

                    <div className="
                        flex justify-end gap-2
                        border-t border-border pt-3
                    ">

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isDeleting}
                            onClick={handleCloseDelete}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="submit"
                            variant="destructive"
                            size="sm"
                            disabled={!canDelete}
                        >

                            {isDeleting ? (

                                <Loader2 className="
                                    size-3.5 animate-spin
                                " />

                            ) : (

                                <Trash2 className="size-3.5" />

                            )}

                            {isDeleting
                                ? "Deleting..."
                                : "Confirm Deletion"}

                        </Button>

                    </div>

                </form>

            </Modal>

        </div>
    );
}