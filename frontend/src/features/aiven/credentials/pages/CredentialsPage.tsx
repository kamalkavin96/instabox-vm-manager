import { useMemo, useState } from "react";

import {
    KeyRound,
    Plus,
    CheckCircle2,
} from "lucide-react";

import { Link } from "react-router-dom";

import AppPageHeader from "@/components/common/AppPageHeader";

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

import { Button } from "@/components/ui/button";

import {
    AivenCredentialSelector,
} from "@/features/aiven/components/AivenCredentialSelector";

import {
    aivenPaths,
} from "../../constants/aiven.paths";

import {
    useAivenCredential,
} from "../../hooks/useAivenCredential";

import {
    normalizeAivenError,
} from "../../utils/aivenError.utils";

import {
    formatAivenDateTime,
} from "../../utils/aivenFormat.utils";

import {
    useAppSelector,
} from "@/store/hooks";

import {
    selectAivenDisplayTimeZone,
} from "../../store/aiven.selectors";

import {
    useGetAivenCredentialsQuery,
} from "../services/aivenCredentialApi";

import type {
    AivenCredential,
} from "../types/aivenCredential.types";

import {
    CredentialDialog,
} from "../components/CredentialDialog";

import {
    CredentialActions,
} from "../components/CredentialActions";

import {
    CredentialStatusBadge,
} from "../components/CredentialStatusBadge";


const EMPTY_CREDENTIALS: AivenCredential[] = [];


export default function CredentialsPage() {

    const [search, setSearch] = useState("");

    const [page, setPage] = useState(1);

    const [pageSize, setPageSize] = useState(10);

    const [dialogOpen, setDialogOpen] =
        useState(false);

    const [editingCredential, setEditingCredential] =
        useState<AivenCredential>();

    const { credentialId } = useAivenCredential();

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
    } = useGetAivenCredentialsQuery();

    const credentials =
        currentData ?? EMPTY_CREDENTIALS;


    const filteredCredentials = useMemo(() => {

        const keyword = search.trim().toLowerCase();

        if (!keyword) return credentials;

        return credentials.filter((credential) =>

            [
                credential.name,
                credential.description,
                credential.maskedToken,
                String(credential.id),
                credential.lastValidationStatus,
            ].some((value) =>
                value?.toLowerCase().includes(keyword),
            ),

        );

    }, [credentials, search]);


    const pageCount = Math.max(
        1,
        Math.ceil(
            filteredCredentials.length / pageSize,
        ),
    );

    const currentPage = Math.min(page, pageCount);

    const visibleCredentials =
        filteredCredentials.slice(
            (currentPage - 1) * pageSize,
            currentPage * pageSize,
        );


    function handleCreate() {

        setEditingCredential(undefined);

        setDialogOpen(true);

    }


    function handleEdit(
        credential: AivenCredential,
    ) {

        setEditingCredential(credential);

        setDialogOpen(true);

    }


    function handleClose() {

        setDialogOpen(false);

        setEditingCredential(undefined);

    }


    const columns: AppTableColumn<AivenCredential>[] = [

        {
            id: "name",
            header: "Credential Name",
            cell: (credential) => (
                <div className="flex items-center gap-2">
                    <KeyRound className="size-4 text-muted-foreground" />

                    <Link
                        className="font-medium text-primary hover:underline"
                        to={aivenPaths.credentialDetails(
                            credential.id,
                        )}
                    >
                        {credential.name}
                    </Link>

                    {credential.id === credentialId && (
                        <CheckCircle2
                            aria-label="Selected credential"
                            className="size-4 text-green-600"
                        />
                    )}
                </div>
            ),
        },

        {
            id: "token",
            header: "API Token",
            cell: (credential) => (
                <span className="font-mono text-xs">
                    {credential.maskedToken}
                </span>
            ),
        },

        {
            id: "status",
            header: "Status",
            cell: (credential) => (
                <CredentialStatusBadge
                    credential={credential}
                />
            ),
        },

        {
            id: "expiration",
            header: "Expires At",
            cell: (credential) =>
                credential.expiresAt
                    ? formatAivenDateTime(
                        credential.expiresAt,
                        timeZone,
                    )
                    : "No expiration",
        },

        {
            id: "validated",
            header: "Last Validated",
            cell: (credential) =>
                formatAivenDateTime(
                    credential.lastValidatedAt,
                    timeZone,
                ),
        },

        {
            id: "created",
            header: "Created At",
            cell: (credential) =>
                formatAivenDateTime(
                    credential.createdAt,
                    timeZone,
                ),
        },

    ];


    return (
        <div className="space-y-4">

            <AppPageHeader
                title="Credentials"
                subtitle="Manage Aiven API credentials"
                breadcrumb="Aiven / Credentials"
                icon={<KeyRound className="size-5" />}
                metadata={
                    <span>
                        {credentials.length} credentials
                    </span>
                }
                actions={
                    <Button onClick={handleCreate}>
                        <Plus className="size-4" />
                        Add Credential
                    </Button>
                }
            />

            <AppTableToolbar
                search={search}
                onSearchChange={(value) => {
                    setSearch(value);
                    setPage(1);
                }}
                searchPlaceholder="Search credentials..."
                onRefresh={() => refetch()}
                isRefreshing={isFetching}
                filters={
                    <AivenCredentialSelector />
                }
            />

            <AppDataTable
                data={visibleCredentials}
                columns={columns}
                getRowId={(credential) => credential.id}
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
                        ? "No matching credentials"
                        : "No credentials found"
                }
                emptyDescription={
                    search.trim()
                        ? "Try changing your search."
                        : "Add your first Aiven API credential."
                }
                emptyActions={
                    search.trim()
                        ? (
                            <Button
                                variant="outline"
                                onClick={() => {
                                    setSearch("");
                                    setPage(1);
                                }}
                            >
                                Clear Search
                            </Button>
                        )
                        : (
                            <Button onClick={handleCreate}>
                                <Plus className="size-4" />
                                Add Credential
                            </Button>
                        )
                }
                rowActions={(credential) => (
                    <CredentialActions
                        credential={credential}
                        onEdit={handleEdit}
                    />
                )}
            />

            {filteredCredentials.length > 0 && (
                <AppTablePagination
                    page={currentPage}
                    pageSize={pageSize}
                    totalItems={
                        filteredCredentials.length
                    }
                    onPageChange={setPage}
                    onPageSizeChange={(size) => {
                        setPageSize(size);
                        setPage(1);
                    }}
                />
            )}

            <CredentialDialog
                open={dialogOpen}
                credential={editingCredential}
                onClose={handleClose}
            />

        </div>
    );

}