import { useEffect, useState } from "react";

import {
    AlertTriangle,
    Loader2,
    Trash2,
} from "lucide-react";

import { toast } from "sonner";

import AppModal from "@/components/common/AppModal";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    useDeleteAwsDynamoDbTableMutation,
} from "../api/awsDynamoDbApi";

import type {
    AwsDynamoDbTable,
} from "../types/awsDynamoDb.types";

import { getApiError } from "../utils/dynamoDbUtils";

interface Props {

    open: boolean;

    table: AwsDynamoDbTable;

    onClose: () => void;

    onSuccess?: () => void;
}

export default function DeleteDynamoDbTableModal({

    open,
    table,
    onClose,
    onSuccess,

}: Props) {

    const [confirmation, setConfirmation] = useState("");

    const [deleteTable, { isLoading }] =
        useDeleteAwsDynamoDbTableMutation();

    useEffect(() => {

        setConfirmation("");

    }, [open, table.tableName]);

    const allowed =
        confirmation === table.tableName &&
        !table.deletionProtectionEnabled &&
        table.tableStatus === "ACTIVE";

    const submit = async () => {

        if (!allowed || isLoading) return;

        try {

            await deleteTable({

                accountId: table.accountId,

                region: table.region,

                tableName: table.tableName,

                confirmation,

            }).unwrap();

            toast.success("Table deletion submitted");

            onSuccess?.();

            onClose();

        } catch (error) {

            toast.error(getApiError(error));
        }
    };

    return (

        <AppModal
            open={open}
            onClose={onClose}
            busy={isLoading}
            title="Delete DynamoDB Table"
            description="This operation permanently deletes the AWS table."
            icon={<Trash2 className="size-5 text-destructive" />}
            width={460}
            height={400}
            footer={

                <div className="flex flex-wrap justify-end gap-2">

                    <Button
                        variant="outline"
                        disabled={isLoading}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        variant="destructive"
                        disabled={!allowed || isLoading}
                        onClick={submit}
                        className="gap-2"
                    >

                        {isLoading && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        Delete Table

                    </Button>

                </div>
            }
        >

            <div className="space-y-4">

                <div className="flex items-start gap-3 rounded-lg border border-destructive/20 bg-destructive/5 p-3">

                    <AlertTriangle className="size-5 shrink-0 text-destructive" />

                    <div className="min-w-0 space-y-1">

                        <p className="break-all text-sm font-semibold">
                            {table.tableName}
                        </p>

                        <p className="text-xs text-muted-foreground">
                            Region: {table.region}
                        </p>

                        <p className="text-xs text-destructive">
                            All items and indexes in this table will be deleted.
                        </p>

                    </div>

                </div>

                {table.deletionProtectionEnabled && (

                    <p className="text-xs text-amber-600">
                        Disable deletion protection before deleting this table.
                    </p>

                )}

                <div className="space-y-2">

                    <Label htmlFor="ddb-delete-confirmation">
                        Enter the exact table name to confirm
                    </Label>

                    <Input
                        id="ddb-delete-confirmation"
                        value={confirmation}
                        placeholder={table.tableName}
                        disabled={isLoading}
                        onChange={event =>
                            setConfirmation(event.target.value)
                        }
                    />

                </div>

            </div>

        </AppModal>
    );
}