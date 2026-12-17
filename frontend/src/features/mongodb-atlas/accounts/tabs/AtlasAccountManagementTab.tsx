import { useState } from "react";

import {
    RefreshCw,
    Power,
    Trash2,
    Loader2,
    AlertTriangle,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
    CardContent,
} from "@/components/ui/card";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

import {
    Alert,
    AlertDescription,
} from "@/components/ui/alert";

import AtlasSyncStatusBadge from "../../common/components/AtlasSyncStatusBadge";

import {
    formatAtlasDateTime,
} from "../../common/utils/atlasFormat.utils";

import type {
    AtlasAccountResponse,
} from "../types/atlasAccount.types";

interface AtlasAccountManagementTabProps {
    account: AtlasAccountResponse;
    isBusy?: boolean;
    isSyncing?: boolean;
    isToggling?: boolean;
    onSync: () => void | Promise<void>;
    onToggleEnabled: () => Promise<boolean>;
    onDelete: () => void;
}

export default function AtlasAccountManagementTab({
    account,
    isBusy = false,
    isSyncing = false,
    isToggling = false,
    onSync,
    onToggleEnabled,
    onDelete,
}: AtlasAccountManagementTabProps) {

    const [toggleOpen, setToggleOpen] = useState(false);

    const isLocked =
        isBusy || account.syncStatus === "SYNCING";

    const handleToggle = async () => {

        const success = await onToggleEnabled();

        if (success) {
            setToggleOpen(false);
        }
    };

    return (
        <div className="space-y-6">

            <Card>

                <CardHeader>

                    <CardTitle>
                        Resource Synchronization
                    </CardTitle>

                    <CardDescription>
                        Import organizations, projects and clusters
                        accessible through this Atlas account.
                    </CardDescription>

                </CardHeader>

                <CardContent className="space-y-4">

                    <div className="flex flex-wrap items-center justify-between gap-4">

                        <div className="space-y-2">

                            <AtlasSyncStatusBadge
                                status={
                                    isSyncing
                                        ? "SYNCING"
                                        : account.syncStatus
                                }
                            />

                            <p className="text-xs text-muted-foreground">

                                Last synchronized: {
                                    formatAtlasDateTime(account.syncedAt)
                                }

                            </p>

                        </div>

                        <Button
                            disabled={isLocked || !account.enabled}
                            onClick={() => void onSync()}
                        >

                            {isSyncing ? (
                                <Loader2 className="mr-2 size-4 animate-spin" />
                            ) : (
                                <RefreshCw className="mr-2 size-4" />
                            )}

                            Synchronize Account

                        </Button>

                    </div>

                </CardContent>

            </Card>

            <Card>

                <CardHeader>

                    <CardTitle>
                        Account Availability
                    </CardTitle>

                    <CardDescription>
                        Enable or disable this local account configuration.
                    </CardDescription>

                </CardHeader>

                <CardContent>

                    <div className="flex flex-wrap items-center justify-between gap-4">

                        <div className="space-y-1">

                            <p className="text-sm font-medium">
                                {account.enabled
                                    ? "Account Enabled"
                                    : "Account Disabled"}
                            </p>

                            <p className="text-xs text-muted-foreground">
                                Imported resources and saved connection
                                profiles are retained.
                            </p>

                        </div>

                        <Button
                            variant="outline"
                            disabled={isLocked}
                            onClick={() => setToggleOpen(true)}
                        >

                            <Power className="mr-2 size-4" />

                            {account.enabled
                                ? "Disable Account"
                                : "Enable Account"}

                        </Button>

                    </div>

                </CardContent>

            </Card>

            <Card className="border-destructive/30">

                <CardHeader>

                    <CardTitle className="text-destructive">
                        Danger Zone
                    </CardTitle>

                    <CardDescription>
                        Permanently remove local account information.
                    </CardDescription>

                </CardHeader>

                <CardContent className="space-y-4">

                    <Alert variant="destructive">

                        <AlertTriangle className="size-4" />

                        <AlertDescription>
                            Removing this account deletes its imported
                            organizations, projects, clusters and saved
                            database connection profiles from Cloud Manager.
                            Actual MongoDB Atlas resources remain unchanged.
                        </AlertDescription>

                    </Alert>

                    <div className="flex flex-wrap items-center justify-between gap-4">

                        <div className="space-y-1">

                            <p className="text-sm font-medium">
                                Remove Atlas Account
                            </p>

                            <p className="text-xs text-muted-foreground">
                                This local operation cannot be undone.
                            </p>

                        </div>

                        <Button
                            variant="destructive"
                            disabled={isLocked}
                            onClick={onDelete}
                        >
                            <Trash2 className="mr-2 size-4" />
                            Remove Account
                        </Button>

                    </div>

                </CardContent>

            </Card>

            <Dialog
                open={toggleOpen}
                onOpenChange={open => {
                    if (!isToggling) {
                        setToggleOpen(open);
                    }
                }}
            >

                <DialogContent>

                    <DialogHeader>

                        <DialogTitle>

                            {account.enabled
                                ? "Disable Atlas Account?"
                                : "Enable Atlas Account?"}

                        </DialogTitle>

                        <DialogDescription>

                            {account.enabled
                                ? "Account-level synchronization and credential validation will be unavailable while this account is disabled."
                                : "This account will become available for synchronization and credential validation again."}

                            {" "}Existing imported resources will be retained.

                        </DialogDescription>

                    </DialogHeader>

                    <DialogFooter>

                        <Button
                            variant="outline"
                            disabled={isToggling}
                            onClick={() => setToggleOpen(false)}
                        >
                            Cancel
                        </Button>

                        <Button
                            disabled={isBusy}
                            onClick={() => void handleToggle()}
                        >

                            {isToggling && (
                                <Loader2 className="mr-2 size-4 animate-spin" />
                            )}

                            {account.enabled ? "Disable" : "Enable"}

                        </Button>

                    </DialogFooter>

                </DialogContent>

            </Dialog>

        </div>
    );
}
