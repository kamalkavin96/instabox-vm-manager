import {
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";

import {
    Users,
    UserPlus,
    ShieldCheck,
    CheckCircle2,
    RefreshCw,
    AlertTriangle,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

import {
    AppEmptyState,
} from "@/components/common/AppEmptyState";

import {
    useGetAivenPostgresUsersQuery,
    useSyncAivenPostgresUsersMutation,
} from "../services/aivenPostgresApi";

import {
    isPostgresService,
    isProtectedPostgresUser,
    getPostgresResourceSummary,
} from "../utils/aivenPostgres.utils";

import {
    normalizeAivenError,
    getAivenErrorMessage,
} from "../../utils/aivenError.utils";

import {
    PostgresUserTable,
} from "./components/PostgresUserTable";

import {
    PostgresUserDialog,
} from "./components/PostgresUserDialog";

import {
    PostgresUserCredentialDialog,
} from "./components/PostgresUserCredentialDialog";

import {
    PostgresUserPasswordDialog,
} from "./components/PostgresUserPasswordDialog";

import {
    PostgresUserDeleteDialog,
} from "./components/PostgresUserDeleteDialog";

import type {
    AivenPostgresUser,
    AivenPostgresUserCredential,
} from "../types/aivenPostgres.types";

import type {
    AivenService,
} from "../../services/types/aivenService.types";


interface PostgresUsersTabProps {

    service: AivenService;

    credentialId: number | null;

    disabled?: boolean;
}


type UserDialogState =

    | { type: "closed" }

    | { type: "create" }

    | {
        type: "credentials";
        credential: AivenPostgresUserCredential;
    }

    | {
        type: "password";
        user: AivenPostgresUser;
    }

    | {
        type: "delete";
        user: AivenPostgresUser;
    };


const EMPTY_USERS: AivenPostgresUser[] = [];


export function PostgresUsersTab(
    props: PostgresUsersTabProps,
) {

    if (!isPostgresService(props.service.serviceType)) {

        return (
            <AppEmptyState
                icon={Users}
                title="Unsupported Service"
                description="User management is available only for PostgreSQL."
            />
        );

    }


    return (
        <PostgresUsersContent
            key={`${props.service.id}:${props.credentialId ?? "local"}`}
            {...props}
        />
    );
}


function PostgresUsersContent({
    service,
    credentialId,
    disabled = false,
}: PostgresUsersTabProps) {

    const serviceId = service.id;

    const syncing = useRef(false);


    const [includeMissing, setIncludeMissing] =
        useState(false);

    const [dialog, setDialog] =
        useState<UserDialogState>({
            type: "closed",
        });


    const query = useGetAivenPostgresUsersQuery({

        serviceId,

        includeMissing,

    });


    const users =
        query.currentData ?? EMPTY_USERS;


    const [
        syncUsers,
        { isLoading: isSyncing },
    ] = useSyncAivenPostgresUsersMutation();


    const summary = useMemo(() => {

        return {

            ...getPostgresResourceSummary(users),

            protected: users.filter(

                (user) =>
                    user.present &&
                    isProtectedPostgresUser(user.username),

            ).length,

        };

    }, [users]);


    const dialogOpen =
        dialog.type !== "closed";


    const canSync =

        credentialId !== null &&

        !disabled &&

        !query.isFetching &&

        !isSyncing &&

        !dialogOpen;


    const canManage =

        canSync &&

        !query.isError;


    function closeDialog() {

        setDialog({
            type: "closed",
        });

    }


    function handleRefresh() {

        if (
            query.isFetching ||
            query.isUninitialized ||
            isSyncing ||
            dialogOpen
        ) return;


        void query.refetch();

    }


    async function handleSync() {

        if (
            credentialId === null ||
            !canSync ||
            syncing.current
        ) return;


        syncing.current = true;


        try {

            await syncUsers({

                credentialId,

                serviceId,

            }).unwrap();


            toast.success(
                "PostgreSQL users synchronized",
            );

        } catch (error) {

            toast.error(
                getAivenErrorMessage(error),
            );

        } finally {

            syncing.current = false;

        }
    }


    function canManageUser(
        user: AivenPostgresUser,
    ): boolean {

        return (

            canManage &&

            user.serviceId === serviceId &&

            user.present &&

            !isProtectedPostgresUser(user.username)

        );
    }


    function handleResetPassword(
        user: AivenPostgresUser,
    ) {

        if (!canManageUser(user)) return;


        setDialog({

            type: "password",

            user,

        });

    }


    function handleDelete(
        user: AivenPostgresUser,
    ) {

        if (!canManageUser(user)) return;


        setDialog({

            type: "delete",

            user,

        });

    }


    return (
        <div className="space-y-4">

            {/* Header */}

            <div className="flex flex-wrap items-center justify-between gap-3">

                <div className="space-y-1">

                    <h2 className="text-base font-semibold">
                        PostgreSQL Users
                    </h2>

                    <p className="text-xs text-muted-foreground">
                        Manage database users in {service.serviceName}.
                    </p>

                </div>


                <div className="flex flex-wrap gap-2">

                    <Button
                        variant="outline"
                        disabled={!canSync}
                        onClick={handleSync}
                    >

                        <RefreshCw
                            className={
                                isSyncing
                                    ? "size-4 animate-spin"
                                    : "size-4"
                            }
                        />

                        {isSyncing
                            ? "Synchronizing..."
                            : "Sync Users"}

                    </Button>


                    <Button
                        disabled={!canManage}
                        onClick={() =>
                            setDialog({ type: "create" })
                        }
                    >

                        <UserPlus className="size-4" />

                        Create User

                    </Button>

                </div>

            </div>


            {/* Summary */}

            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">

                <SummaryCard
                    label="Loaded Records"
                    value={summary.total}
                    icon={<Users className="size-5 text-primary" />}
                />

                <SummaryCard
                    label="Present Users"
                    value={summary.present}
                    icon={
                        <CheckCircle2 className="size-5 text-emerald-600" />
                    }
                />

                <SummaryCard
                    label="Protected Users"
                    value={summary.protected}
                    icon={
                        <ShieldCheck className="size-5 text-amber-600" />
                    }
                />

                <SummaryCard
                    label="Missing Users"
                    value={
                        includeMissing
                            ? summary.missing
                            : "Hidden"
                    }
                    icon={
                        <AlertTriangle className="size-5 text-muted-foreground" />
                    }
                />

            </div>


            {/* Data source */}

            <div className="rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">

                Showing locally synchronized user records.
                Passwords are not included in the user inventory.
                Use Sync Users to retrieve the latest information.

            </div>


            {/* Credential warning */}

            {credentialId === null && (

                <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 p-3">

                    <AlertTriangle className="size-4 shrink-0 text-amber-600" />

                    <p className="text-xs text-muted-foreground">

                        Select a credential to enable user
                        creation, synchronization, password
                        reset and deletion.

                    </p>

                </div>

            )}


            {/* Include missing */}

            <div className="rounded-md border bg-card p-3">

                <Label className="flex cursor-pointer items-center gap-2">

                    <input
                        type="checkbox"
                        checked={includeMissing}
                        disabled={isSyncing || dialogOpen}
                        className="size-4 accent-primary"
                        onChange={(event) =>
                            setIncludeMissing(
                                event.target.checked,
                            )
                        }
                    />

                    Include missing users

                </Label>

            </div>


            {/* Table */}

            <PostgresUserTable
                key={String(includeMissing)}
                users={users}
                credentialId={credentialId}
                isLoading={
                    query.isLoading ||
                    (
                        query.isFetching &&
                        !query.currentData
                    )
                }
                isFetching={
                    query.isFetching ||
                    isSyncing
                }
                actionsDisabled={!canManage}
                error={
                    query.isError
                        ? normalizeAivenError(query.error)
                        : null
                }
                onRefresh={handleRefresh}
                onResetPassword={handleResetPassword}
                onDelete={handleDelete}
            />


            {/* Create user */}

            {credentialId !== null &&
                dialog.type === "create" && (

                    <PostgresUserDialog
                        open
                        serviceId={serviceId}
                        credentialId={credentialId}
                        onClose={closeDialog}
                        onCreated={(credential) => {

                            setDialog({

                                type: "credentials",

                                credential,

                            });

                        }}
                    />

                )}


            {/* Generated credentials */}

            {dialog.type === "credentials" && (

                <PostgresUserCredentialDialog
                    credential={dialog.credential}
                    onClose={closeDialog}
                />

            )}


            {/* Reset password */}

            {credentialId !== null &&
                dialog.type === "password" && (

                    <PostgresUserPasswordDialog
                        user={dialog.user}
                        credentialId={credentialId}
                        onClose={closeDialog}
                    />

                )}


            {/* Delete user */}

            {credentialId !== null &&
                dialog.type === "delete" && (

                    <PostgresUserDeleteDialog
                        user={dialog.user}
                        credentialId={credentialId}
                        onClose={closeDialog}
                    />

                )}

        </div>
    );
}


function SummaryCard({
    label,
    value,
    icon,
}: {
    label: string;
    value: number | string;
    icon: ReactNode;
}) {

    return (
        <div className="flex items-center justify-between gap-3 rounded-lg border bg-card p-4">

            <div className="space-y-1">

                <p className="text-xs text-muted-foreground">
                    {label}
                </p>

                <p className="text-2xl font-semibold tabular-nums">
                    {value}
                </p>

            </div>

            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">

                {icon}

            </div>

        </div>
    );
}