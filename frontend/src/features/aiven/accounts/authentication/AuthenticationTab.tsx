import {
    useMemo,
    useRef,
    useState,
} from "react";

import {
    KeyRound,
    Plus,
    Eye,
    Pencil,
    Trash2,
    MoreHorizontal,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

import {
    AppDataTable,
    type AppTableColumn,
} from "@/components/common/AppDataTable";

import {
    AppTableToolbar,
} from "@/components/common/AppTableToolbar";

import {
    AppTablePagination,
} from "@/components/common/AppTablePagination";

import {
    AppStatusBadge,
} from "@/components/common/AppStatusBadge";

import {
    AppConfirmDialog,
} from "@/components/common/AppConfirmDialog";

import {
    AppEmptyState,
} from "@/components/common/AppEmptyState";

import { useAppSelector } from "@/store/hooks";

import {
    selectAivenDisplayTimeZone,
} from "../../store/aiven.selectors";

import {
    formatAivenDateTime,
} from "../../utils/aivenFormat.utils";

import {
    normalizeAivenError,
    getAivenErrorMessage,
} from "../../utils/aivenError.utils";

import {
    useGetAivenAuthenticationMethodsQuery,
    useDeleteAivenAuthenticationMethodMutation,
} from "./services/aivenAuthenticationApi";

import {
    AuthenticationDialog,
} from "./components/AuthenticationDialog";

import {
    AuthenticationDetailsDialog,
} from "./components/AuthenticationDetailsDialog";

import type {
    AivenAuthentication,
} from "./types/aivenAuthentication.types";


interface AuthenticationTabProps {

    credentialId: number | null;

    accountId: string;

}


const EMPTY_METHODS: AivenAuthentication[] = [];


export function AuthenticationTab({
    credentialId,
    accountId,
}: AuthenticationTabProps) {

    if (credentialId === null) {

        return (
            <AppEmptyState
                icon={KeyRound}
                title="Select a credential"
                description="Select an Aiven credential to manage account authentication."
            />
        );

    }

    return (
        <AuthenticationWorkspace
            key={`${credentialId}:${accountId}`}
            credentialId={credentialId}
            accountId={accountId}
        />
    );

}


function AuthenticationWorkspace({
    credentialId,
    accountId,
}: {
    credentialId: number;
    accountId: string;
}) {

    const [search, setSearch] = useState("");

    const [page, setPage] = useState(1);

    const [pageSize, setPageSize] = useState(10);

    const [dialogOpen, setDialogOpen] =
        useState(false);

    const [editingMethod, setEditingMethod] =
        useState<AivenAuthentication>();

    const [viewMethodId, setViewMethodId] =
        useState<string | null>(null);

    const [deletingMethod, setDeletingMethod] =
        useState<AivenAuthentication | null>(null);

    const deleting = useRef(false);

    const timeZone = useAppSelector(
        selectAivenDisplayTimeZone,
    );


    const {
        currentData,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetAivenAuthenticationMethodsQuery({

        credentialId,

        accountId,

    });


    const [
        deleteMethod,
        { isLoading: isDeleting },
    ] = useDeleteAivenAuthenticationMethodMutation();


    const methods = currentData ?? EMPTY_METHODS;


    const filteredMethods = useMemo(() => {

        const keyword = search.trim().toLowerCase();

        if (!keyword) return methods;

        return methods.filter((method) => [

            method.authentication_method_id,

            method.authentication_method_name,

            method.authentication_method_type,

            method.state,

        ].some(
            (value) =>
                value?.toLowerCase().includes(keyword),
        ));

    }, [methods, search]);


    const currentPage = Math.min(

        page,

        Math.max(
            1,
            Math.ceil(
                filteredMethods.length / pageSize,
            ),
        ),

    );


    const visibleMethods = filteredMethods.slice(

        (currentPage - 1) * pageSize,

        currentPage * pageSize,

    );


    function handleCreate() {

        setEditingMethod(undefined);

        setDialogOpen(true);

    }


    function handleEdit(
        method: AivenAuthentication,
    ) {

        setEditingMethod(method);

        setDialogOpen(true);

    }


    async function handleDelete() {

        if (
            !deletingMethod ||
            deleting.current
        ) return;

        deleting.current = true;

        try {

            await deleteMethod({

                credentialId,

                accountId,

                methodId:
                    deletingMethod.authentication_method_id,

            }).unwrap();

            toast.success(
                "Authentication method deleted",
            );

            setDeletingMethod(null);

            setPage(1);

        } catch (error) {

            toast.error(
                getAivenErrorMessage(error),
            );

        } finally {

            deleting.current = false;

        }

    }


    const columns:
        AppTableColumn<AivenAuthentication>[] = [

            {
                id: "name",
                header: "Method Name",
                cell: (method) => (

                    <button
                        type="button"
                        className="font-medium text-primary hover:underline"
                        onClick={() =>
                            setViewMethodId(
                                method.authentication_method_id,
                            )
                        }
                    >
                        {method.authentication_method_name}
                    </button>

                ),
            },

            {
                id: "type",
                header: "Type",
                cell: (method) => (

                    <AppStatusBadge
                        label={
                            method.authentication_method_type.toUpperCase()
                        }
                        tone={
                            method.authentication_method_type === "saml"
                                ? "info"
                                : "neutral"
                        }
                        showIcon={false}
                    />

                ),
            },

            {
                id: "enabled",
                header: "Status",
                cell: (method) => (

                    <AppStatusBadge
                        label={
                            method.authentication_method_enabled == null
                                ? "Unknown"
                                : method.authentication_method_enabled
                                    ? "Enabled"
                                    : "Disabled"
                        }
                        tone={
                            method.authentication_method_enabled
                                ? "success"
                                : "neutral"
                        }
                    />

                ),
            },

            {
                id: "state",
                header: "State",
                cell: (method) =>
                    method.state ?? "—",
            },

            {
                id: "tokenAge",
                header: "Token Lifetime",
                cell: (method) =>
                    method.auth_token_max_age_seconds == null
                        ? "—"
                        : `${method.auth_token_max_age_seconds} s`,
            },

            {
                id: "extend",
                header: "Auto Extend",
                cell: (method) =>
                    method.auth_token_extend_when_used == null
                        ? "—"
                        : method.auth_token_extend_when_used
                            ? "Yes"
                            : "No",
            },

            {
                id: "created",
                header: "Created At",
                cell: (method) =>
                    formatAivenDateTime(
                        method.create_time,
                        timeZone,
                    ),
            },

        ];


    return (
        <div className="space-y-4">

            <div className="flex flex-wrap items-center justify-between gap-3">

                <div>

                    <h2 className="font-semibold">
                        Authentication Methods
                    </h2>

                    <p className="text-sm text-muted-foreground">
                        {methods.length} authentication methods
                    </p>

                </div>

                <Button
                    onClick={handleCreate}
                    disabled={isLoading || isError}
                >
                    <Plus className="size-4" />

                    Create Method

                </Button>

            </div>


            <AppTableToolbar
                search={search}
                onSearchChange={(value) => {

                    setSearch(value);

                    setPage(1);

                }}
                searchPlaceholder="Search authentication methods..."
                onRefresh={() => refetch()}
                isRefreshing={isFetching}
            />


            <AppDataTable
                data={visibleMethods}
                columns={columns}
                getRowId={(method) =>
                    method.authentication_method_id
                }
                isLoading={isLoading}
                isFetching={isFetching}
                error={
                    isError
                        ? normalizeAivenError(error)
                        : null
                }
                onRetry={() => refetch()}
                emptyTitle={
                    search.trim()
                        ? "No matching methods"
                        : "No authentication methods"
                }
                rowActions={(method) => (

                    <DropdownMenu>

                        <DropdownMenuTrigger asChild>

                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Actions for ${method.authentication_method_name}`}
                            >
                                <MoreHorizontal className="size-4" />
                            </Button>

                        </DropdownMenuTrigger>


                        <DropdownMenuContent align="end">

                            <DropdownMenuItem
                                onSelect={() =>
                                    setViewMethodId(
                                        method.authentication_method_id,
                                    )
                                }
                            >
                                <Eye className="size-4" />

                                View Details

                            </DropdownMenuItem>

                            <DropdownMenuItem
                                onSelect={() =>
                                    handleEdit(method)
                                }
                            >
                                <Pencil className="size-4" />

                                Edit Method

                            </DropdownMenuItem>

                            <DropdownMenuSeparator />

                            <DropdownMenuItem
                                className="text-destructive"
                                onSelect={() =>
                                    setDeletingMethod(method)
                                }
                            >
                                <Trash2 className="size-4" />

                                Delete Method

                            </DropdownMenuItem>

                        </DropdownMenuContent>

                    </DropdownMenu>

                )}
            />


            {filteredMethods.length > 0 && (

                <AppTablePagination
                    page={currentPage}
                    pageSize={pageSize}
                    totalItems={filteredMethods.length}
                    onPageChange={setPage}
                    onPageSizeChange={(size) => {

                        setPageSize(size);

                        setPage(1);

                    }}
                />

            )}


            <AuthenticationDialog
                open={dialogOpen}
                credentialId={credentialId}
                accountId={accountId}
                method={editingMethod}
                onClose={() => {

                    setDialogOpen(false);

                    setEditingMethod(undefined);

                }}
            />


            <AuthenticationDetailsDialog
                open={viewMethodId !== null}
                credentialId={credentialId}
                accountId={accountId}
                methodId={viewMethodId}
                onClose={() => setViewMethodId(null)}
            />


            <AppConfirmDialog
                open={deletingMethod !== null}
                onOpenChange={(open) => {

                    if (!open && !isDeleting) {

                        setDeletingMethod(null);

                    }

                }}
                title="Delete Authentication Method?"
                description={`Deleting "${deletingMethod?.authentication_method_name ?? ""}" may prevent users from signing in. Confirm that an alternative authentication method is available.`}
                confirmLabel="Delete Method"
                destructive
                isLoading={isDeleting}
                onConfirm={handleDelete}
            />

        </div>
    );

}