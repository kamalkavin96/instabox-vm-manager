import { useState } from "react";

import {
    Shield,
    Loader2,
    AlertTriangle,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

import { cn } from "@/lib/utils";

import FileIcon from "../FileIcon";

import type {
    FileEntry,
} from "../../types/fileManager.types";

import {
    useChangeFilePermissionsMutation,
} from "../../services/fileManagerApi";

import {
    validatePermissions,
    getFileManagerError,
} from "../../utils/fileManager.utils";

interface FilePermissionsDialogProps {
    open: boolean;
    machineId: string;
    entries: FileEntry[];
    onClose: () => void;
}

const PERMISSION_GROUPS = [
    "Owner",
    "Group",
    "Others",
];

const PERMISSION_FLAGS = [
    { label: "Read", value: 4 },
    { label: "Write", value: 2 },
    { label: "Execute", value: 1 },
];

const PRESETS = [
    { value: "600", label: "Private file" },
    { value: "644", label: "Standard file" },
    { value: "700", label: "Private executable" },
    { value: "755", label: "Executable" },
    { value: "775", label: "Group writable" },
];

function getInitialMode(entries: FileEntry[]): string {

    if (!entries.length) return "";

    const first = entries[0].permissions;

    const samePermissions = entries.every(
        (entry) => entry.permissions === first
    );

    if (!samePermissions) return "";

    if (/^[0-7]{3}$/.test(first)) {
        return first;
    }

    if (/^0[0-7]{3}$/.test(first)) {
        return first.slice(1);
    }

    const symbolic = first.replace(/^[-dl]/, "");

    if (!/^[rwx-]{9}$/.test(symbolic)) {
        return "";
    }

    return [0, 3, 6]
        .map((index) => {

            const group = symbolic.slice(index, index + 3);

            return (
                (group[0] === "r" ? 4 : 0) +
                (group[1] === "w" ? 2 : 0) +
                (group[2] === "x" ? 1 : 0)
            ).toString();
        })
        .join("");
}

function toSymbolic(mode: string): string {

    if (!/^[0-7]{3}$/.test(mode)) {
        return "---------";
    }

    return mode
        .split("")
        .map((digit) => {

            const value = Number(digit);

            return (
                (value & 4 ? "r" : "-") +
                (value & 2 ? "w" : "-") +
                (value & 1 ? "x" : "-")
            );
        })
        .join("");
}

export default function FilePermissionsDialog({
    open,
    machineId,
    entries,
    onClose,
}: FilePermissionsDialogProps) {

    const [mode, setMode] = useState(
        () => getInitialMode(entries)
    );

    const [error, setError] =
        useState<string | null>(null);

    const [changePermissions, { isLoading }] =
        useChangeFilePermissionsMutation();

    const validMode = /^[0-7]{3}$/.test(mode);

    const containsLinks = entries.some(
        (entry) => entry.type === "SYMBOLIC_LINK"
    );

    const worldWritable =
        validMode && Boolean(Number(mode[2]) & 2);

    const togglePermission = (
        groupIndex: number,
        permission: number
    ) => {

        if (!validMode) return;

        const digits = mode.split("").map(Number);

        digits[groupIndex] =
            digits[groupIndex] ^ permission;

        setMode(digits.join(""));
        setError(null);
    };

    const handleSubmit = async () => {

        if (isLoading || containsLinks || !entries.length) return;

        setError(null);

        const validationError = validatePermissions(mode);

        if (validationError) {
            setError(validationError);
            return;
        }

        try {

            const result = await changePermissions({
                machineId,
                paths: entries.map((entry) => entry.path),
                permissions: mode,
            }).unwrap();

            if (result.failed || result.skipped) {

                setError(
                    `${result.succeeded} updated, ` +
                    `${result.failed} failed, ` +
                    `${result.skipped} skipped`
                );

                toast.warning(
                    "Some permissions could not be updated"
                );

                return;
            }

            toast.success(
                `Permissions updated for ${result.succeeded} item(s)`
            );

            onClose();

        } catch (exception) {

            setError(getFileManagerError(exception));
        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                if (!value && !isLoading) onClose();
            }}
        >
            <DialogContent className="sm:max-w-lg">

                <DialogHeader>

                    <DialogTitle className="flex items-center gap-2">
                        <Shield className="size-5 text-primary" />
                        Change permissions
                    </DialogTitle>

                    <DialogDescription>
                        Configure read, write and execute permissions.
                    </DialogDescription>

                </DialogHeader>

                <div className="rounded-md border bg-muted/30 p-3">

                    {entries.length === 1 ? (

                        <div className="flex items-center gap-3">

                            <FileIcon
                                entry={entries[0]}
                                size="lg"
                            />

                            <div className="min-w-0">

                                <p className="truncate text-sm font-medium">
                                    {entries[0].name}
                                </p>

                                <p className="break-all font-mono text-xs text-muted-foreground">
                                    {entries[0].path}
                                </p>

                            </div>

                        </div>

                    ) : (

                        <p className="text-sm font-medium">
                            {entries.length} selected items
                        </p>

                    )}

                </div>

                {!validMode && (

                    <div className="rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">
                        Enter a numeric mode or select a preset to configure permissions.
                    </div>

                )}

                {/* Permission matrix */}

                <div className="overflow-hidden rounded-md border">

                    <div className="grid grid-cols-4 border-b bg-muted/40 py-2 text-center text-xs font-medium">

                        <span />

                        {PERMISSION_FLAGS.map((flag) => (
                            <span key={flag.label}>
                                {flag.label}
                            </span>
                        ))}

                    </div>

                    {PERMISSION_GROUPS.map((group, groupIndex) => (

                        <div
                            key={group}
                            className="grid grid-cols-4 items-center border-b py-3 last:border-0"
                        >

                            <span className="pl-3 text-xs font-medium">
                                {group}
                            </span>

                            {PERMISSION_FLAGS.map((flag) => (

                                <div
                                    key={flag.label}
                                    className="flex justify-center"
                                >

                                    <Checkbox
                                        aria-label={`${group} ${flag.label}`}
                                        disabled={isLoading || !validMode}
                                        checked={
                                            validMode &&
                                            Boolean(
                                                Number(mode[groupIndex]) &
                                                flag.value
                                            )
                                        }
                                        onCheckedChange={() =>
                                            togglePermission(
                                                groupIndex,
                                                flag.value
                                            )
                                        }
                                    />

                                </div>

                            ))}

                        </div>

                    ))}

                </div>

                {/* Numeric and symbolic modes */}

                <div className="grid grid-cols-2 gap-3">

                    <div className="space-y-2">

                        <Label htmlFor="permission-mode">
                            Numeric mode
                        </Label>

                        <Input
                            id="permission-mode"
                            value={mode}
                            maxLength={3}
                            inputMode="numeric"
                            placeholder="755"
                            disabled={isLoading}
                            className="font-mono"
                            onChange={(event) => {

                                const value = event.target.value;

                                if (/^[0-7]{0,3}$/.test(value)) {
                                    setMode(value);
                                    setError(null);
                                }
                            }}
                        />

                    </div>

                    <div className="space-y-2">

                        <Label>Symbolic mode</Label>

                        <div className="flex h-9 items-center rounded-md border bg-muted/30 px-3 font-mono text-sm">
                            {toSymbolic(mode)}
                        </div>

                    </div>

                </div>

                {/* Presets */}

                <div className="space-y-2">

                    <Label>Quick presets</Label>

                    <div className="flex flex-wrap gap-2">

                        {PRESETS.map((preset) => (

                            <Button
                                key={preset.value}
                                variant="outline"
                                size="sm"
                                title={preset.label}
                                disabled={isLoading}
                                className={cn(
                                    "h-8 font-mono text-xs",
                                    mode === preset.value &&
                                    "border-primary bg-primary/10 text-primary"
                                )}
                                onClick={() => {
                                    setMode(preset.value);
                                    setError(null);
                                }}
                            >
                                {preset.value}
                            </Button>

                        ))}

                    </div>

                </div>

                {worldWritable && (

                    <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-700 dark:text-amber-400">

                        <AlertTriangle className="size-4 shrink-0" />

                        Other users will have write access to the selected items.

                    </div>

                )}

                {containsLinks && (

                    <p className="text-xs text-destructive">
                        Permission changes for symbolic links are not supported.
                    </p>

                )}

                {error && (

                    <p role="alert" className="text-xs text-destructive">
                        {error}
                    </p>

                )}

                <DialogFooter>

                    <Button
                        variant="outline"
                        disabled={isLoading}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        disabled={
                            isLoading ||
                            !validMode ||
                            containsLinks ||
                            !entries.length
                        }
                        onClick={() => void handleSubmit()}
                    >

                        {isLoading ? (
                            <Loader2 className="size-4 animate-spin" />
                        ) : (
                            <Shield className="size-4" />
                        )}

                        Apply changes

                    </Button>

                </DialogFooter>

            </DialogContent>
        </Dialog>
    );
}