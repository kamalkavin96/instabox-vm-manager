import { useEffect, useState } from "react";

import {
    Database,
    Loader2,
    AlertTriangle,
} from "lucide-react";

import { toast } from "sonner";

import AppModal from "@/components/common/AppModal";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    useGetAwsAccountsQuery,
    useGetAwsAccountRegionsQuery,
} from "../../accounts/api/awsAccountApi";

import {
    useCreateAwsDynamoDbTableMutation,
    useUpdateAwsDynamoDbTableMutation,
} from "../api/awsDynamoDbApi";

import type {
    AwsDynamoDbTable,
    AwsDynamoDbCreateTableRequest,
    AwsDynamoDbUpdateTableRequest,
    DynamoDbBillingMode,
    DynamoDbKeyType,
    DynamoDbTableClass,
    DynamoDbStreamViewType,
} from "../types/awsDynamoDb.types";

import { getApiError } from "../utils/dynamoDbUtils";

interface Props {

    open: boolean;

    table?: AwsDynamoDbTable;

    defaultAccountId?: number;

    defaultRegion?: string;

    onClose: () => void;

    onSuccess?: () => void;
}

const selectClass = `
    h-9 w-full min-w-0 rounded-md
    border border-input bg-background
    px-3 text-sm outline-none
    focus:ring-2 focus:ring-ring/30
`;

const initialForm: AwsDynamoDbCreateTableRequest = {

    tableName: "",

    partitionKey: "",

    partitionKeyType: "S",

    billingMode: "PAY_PER_REQUEST",

    tableClass: "STANDARD",

    deletionProtectionEnabled: true,

    streamEnabled: false,

    streamViewType: "NEW_AND_OLD_IMAGES",

    readCapacityUnits: 5,

    writeCapacityUnits: 5,
};

export default function AwsDynamoDbTableFormModal({

    open,
    table,
    defaultAccountId,
    defaultRegion,
    onClose,
    onSuccess,

}: Props) {

    const [accountId, setAccountId] = useState(
        defaultAccountId ?? 0
    );

    const [region, setRegion] = useState(
        defaultRegion ?? "ap-south-1"
    );

    const [form, setForm] =
        useState<AwsDynamoDbCreateTableRequest>(initialForm);

    const [error, setError] =
        useState<string | null>(null);

    const { data: accounts = [] } =
        useGetAwsAccountsQuery(undefined, {
            skip: !open,
        });

    const {
        currentData: regions = [],
        isFetching: regionsLoading,
        isError: regionsError,
    } = useGetAwsAccountRegionsQuery(accountId, {
        skip: !open || !accountId || Boolean(table),
    });

    const [createTable, createState] =
        useCreateAwsDynamoDbTableMutation();

    const [updateTable, updateState] =
        useUpdateAwsDynamoDbTableMutation();

    const busy =
        createState.isLoading ||
        updateState.isLoading;

    const eligibleRegions = regions.filter(
        item =>
            item.optInStatus === "opt-in-not-required" ||
            item.optInStatus === "opted-in"
    );

    useEffect(() => {

        if (!open) return;

        setError(null);

        setAccountId(
            table?.accountId ?? defaultAccountId ?? 0
        );

        setRegion(
            table?.region ?? defaultRegion ?? "ap-south-1"
        );

        setForm(
            table
                ? {
                    tableName: table.tableName,
                    partitionKey: table.partitionKey,
                    partitionKeyType: table.partitionKeyType,
                    sortKey: table.sortKey ?? undefined,
                    sortKeyType: table.sortKeyType ?? undefined,
                    billingMode: table.billingMode,
                    tableClass: table.tableClass,
                    deletionProtectionEnabled:
                        table.deletionProtectionEnabled,
                    streamEnabled: table.streamEnabled,
                    streamViewType:
                        table.streamViewType ?? "NEW_AND_OLD_IMAGES",
                    readCapacityUnits:
                        table.readCapacityUnits || 5,
                    writeCapacityUnits:
                        table.writeCapacityUnits || 5,
                }
                : { ...initialForm }
        );

    }, [
        open,
        table,
        defaultAccountId,
        defaultRegion,
    ]);

    const updateField = <
        K extends keyof AwsDynamoDbCreateTableRequest,
    >(
        key: K,
        value: AwsDynamoDbCreateTableRequest[K]
    ) => {

        setForm(previous => ({
            ...previous,
            [key]: value,
        }));

        setError(null);
    };

    const validate = () => {

        if (!accountId) {
            throw new Error("Select an AWS account");
        }

        if (!region.trim()) {
            throw new Error("Select an AWS region");
        }

        if (!table &&
            !/^[a-zA-Z0-9_.-]{3,255}$/.test(form.tableName)) {

            throw new Error(
                "Table name must contain 3–255 valid characters"
            );
        }

        if (!form.partitionKey.trim()) {

            throw new Error("Partition key is required");
        }

        if (form.sortKey?.trim() &&
            form.sortKey.trim() === form.partitionKey.trim()) {

            throw new Error(
                "Partition key and sort key must be different"
            );
        }

        if (form.billingMode === "PROVISIONED") {

            if (
                !Number.isSafeInteger(form.readCapacityUnits) ||
                !Number.isSafeInteger(form.writeCapacityUnits) ||
                (form.readCapacityUnits ?? 0) < 1 ||
                (form.writeCapacityUnits ?? 0) < 1
            ) {

                throw new Error(
                    "Read and write capacity must be positive integers"
                );
            }
        }

        if (form.streamEnabled && !form.streamViewType) {

            throw new Error("Select a stream view type");
        }
    };

    const submit = async () => {

        if (busy) return;

        try {

            validate();

            const provisioned =
                form.billingMode === "PROVISIONED";

            const common = {

                billingMode: form.billingMode,

                tableClass: form.tableClass,

                deletionProtectionEnabled:
                    form.deletionProtectionEnabled,

                streamEnabled: form.streamEnabled,

                streamViewType: form.streamEnabled
                    ? form.streamViewType
                    : undefined,
            };

            if (table) {

                const body: AwsDynamoDbUpdateTableRequest = {};

                if (common.billingMode !== table.billingMode) {
                    body.billingMode = common.billingMode;
                }

                if (common.tableClass !== table.tableClass) {
                    body.tableClass = common.tableClass;
                }

                if (
                    common.deletionProtectionEnabled !==
                    table.deletionProtectionEnabled
                ) {
                    body.deletionProtectionEnabled =
                        common.deletionProtectionEnabled;
                }

                if (
                    common.streamEnabled !== table.streamEnabled ||
                    (
                        common.streamEnabled &&
                        common.streamViewType !== table.streamViewType
                    )
                ) {
                    body.streamEnabled = common.streamEnabled;
                    body.streamViewType = common.streamViewType;
                }

                if (
                    provisioned &&
                    (
                        table.billingMode !== "PROVISIONED" ||
                        form.readCapacityUnits !== table.readCapacityUnits ||
                        form.writeCapacityUnits !== table.writeCapacityUnits
                    )
                ) {
                    body.readCapacityUnits = form.readCapacityUnits;
                    body.writeCapacityUnits = form.writeCapacityUnits;
                }

                if (Object.keys(body).length === 0) {

                    toast.info("No changes to save");

                    return;
                }

                await updateTable({

                    accountId: table.accountId,

                    region: table.region,

                    tableName: table.tableName,

                    body,

                }).unwrap();

                toast.success("Table update submitted");

            } else {

                const body: AwsDynamoDbCreateTableRequest = {

                    ...common,

                    tableName: form.tableName.trim(),

                    partitionKey: form.partitionKey.trim(),

                    partitionKeyType: form.partitionKeyType,

                    sortKey:
                        form.sortKey?.trim() || undefined,

                    sortKeyType:
                        form.sortKey?.trim()
                            ? form.sortKeyType ?? "S"
                            : undefined,

                    readCapacityUnits: provisioned
                        ? form.readCapacityUnits
                        : undefined,

                    writeCapacityUnits: provisioned
                        ? form.writeCapacityUnits
                        : undefined,
                };

                await createTable({

                    accountId,

                    region,

                    body,

                }).unwrap();

                toast.success("Table creation submitted");
            }

            onSuccess?.();

            onClose();

        } catch (exception) {

            const message = getApiError(exception);

            setError(message);

            toast.error(message);
        }
    };

    return (

        <AppModal
            open={open}
            onClose={onClose}
            busy={busy}
            width={640}
            height={700}
            title={table ? "Edit DynamoDB Table" : "Create DynamoDB Table"}
            description="Configure your AWS NoSQL database table."
            icon={<Database className="size-5" />}
            footer={

                <div className="flex flex-wrap justify-end gap-2">

                    <Button
                        variant="outline"
                        disabled={busy}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        disabled={busy}
                        onClick={submit}
                        className="gap-2"
                    >

                        {busy && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        {busy
                            ? "Saving..."
                            : table
                                ? "Save Changes"
                                : "Create Table"}

                    </Button>

                </div>
            }
        >

            <fieldset
                disabled={busy}
                className="min-w-0 space-y-4"
            >

                {/* ACCOUNT AND REGION */}

                <section className="min-w-0 space-y-3 rounded-lg border p-3">

                    <h3 className="text-sm font-semibold">
                        AWS Configuration
                    </h3>

                    <div className="space-y-1.5">

                        <Label htmlFor="ddb-account">
                            AWS Account
                        </Label>

                        <select
                            id="ddb-account"
                            className={selectClass}
                            value={accountId}
                            disabled={Boolean(table)}
                            onChange={event => {

                                const id = Number(event.target.value);

                                setAccountId(id);

                                const account = accounts.find(
                                    item => item.id === id
                                );

                                setRegion(
                                    account?.defaultRegion ?? "ap-south-1"
                                );
                            }}
                        >

                            <option value={0}>
                                Select AWS account
                            </option>

                            {accounts.map(account => (

                                <option
                                    key={account.id}
                                    value={account.id}
                                >
                                    {account.accountName}
                                </option>

                            ))}

                        </select>

                    </div>

                    <div className="space-y-1.5">

                        <Label htmlFor="ddb-region">
                            AWS Region
                        </Label>

                        {eligibleRegions.length > 0 && !table ? (

                            <select
                                id="ddb-region"
                                className={selectClass}
                                value={region}
                                onChange={event =>
                                    setRegion(event.target.value)
                                }
                            >

                                {!eligibleRegions.some(
                                    item => item.regionName === region
                                ) && (
                                    <option value={region}>
                                        {region}
                                    </option>
                                )}

                                {eligibleRegions.map(item => (

                                    <option
                                        key={item.regionName}
                                        value={item.regionName}
                                    >
                                        {item.regionName}
                                    </option>

                                ))}

                            </select>

                        ) : (

                            <Input
                                id="ddb-region"
                                value={region}
                                disabled={Boolean(table)}
                                onChange={event =>
                                    setRegion(event.target.value)
                                }
                            />

                        )}

                        {regionsLoading && (
                            <p className="text-xs text-muted-foreground">
                                Loading regions...
                            </p>
                        )}

                        {regionsError && (
                            <p className="text-xs text-amber-600">
                                Region discovery unavailable. Enter a region manually.
                            </p>
                        )}

                    </div>

                </section>

                {/* TABLE SCHEMA */}

                <section className="min-w-0 space-y-3 rounded-lg border p-3">

                    <h3 className="text-sm font-semibold">
                        Table Schema
                    </h3>

                    <div className="space-y-1.5">

                        <Label htmlFor="ddb-name">
                            Table Name
                        </Label>

                        <Input
                            id="ddb-name"
                            value={form.tableName}
                            disabled={Boolean(table)}
                            placeholder="Users"
                            onChange={event =>
                                updateField(
                                    "tableName",
                                    event.target.value
                                )
                            }
                        />

                    </div>

                    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_100px] gap-3">

                        <div className="min-w-0 space-y-1.5">

                            <Label htmlFor="ddb-partition-key">
                                Partition Key
                            </Label>

                            <Input
                                id="ddb-partition-key"
                                value={form.partitionKey}
                                disabled={Boolean(table)}
                                placeholder="userId"
                                onChange={event =>
                                    updateField(
                                        "partitionKey",
                                        event.target.value
                                    )
                                }
                            />

                        </div>

                        <div className="space-y-1.5">

                            <Label htmlFor="ddb-partition-type">
                                Type
                            </Label>

                            <select
                                id="ddb-partition-type"
                                className={selectClass}
                                value={form.partitionKeyType}
                                disabled={Boolean(table)}
                                onChange={event =>
                                    updateField(
                                        "partitionKeyType",
                                        event.target.value as DynamoDbKeyType
                                    )
                                }
                            >
                                <option value="S">String</option>
                                <option value="N">Number</option>
                                <option value="B">Binary</option>
                            </select>

                        </div>

                    </div>

                    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_100px] gap-3">

                        <div className="min-w-0 space-y-1.5">

                            <Label htmlFor="ddb-sort-key">
                                Sort Key (Optional)
                            </Label>

                            <Input
                                id="ddb-sort-key"
                                value={form.sortKey ?? ""}
                                disabled={Boolean(table)}
                                placeholder="createdAt"
                                onChange={event =>
                                    updateField(
                                        "sortKey",
                                        event.target.value
                                    )
                                }
                            />

                        </div>

                        <div className="space-y-1.5">

                            <Label htmlFor="ddb-sort-type">
                                Type
                            </Label>

                            <select
                                id="ddb-sort-type"
                                className={selectClass}
                                value={form.sortKeyType ?? "S"}
                                disabled={Boolean(table) || !form.sortKey}
                                onChange={event =>
                                    updateField(
                                        "sortKeyType",
                                        event.target.value as DynamoDbKeyType
                                    )
                                }
                            >
                                <option value="S">String</option>
                                <option value="N">Number</option>
                                <option value="B">Binary</option>
                            </select>

                        </div>

                    </div>

                    {table && (

                        <p className="text-xs text-muted-foreground">
                            Table name and primary keys cannot be modified.
                        </p>

                    )}

                </section>

                {/* BILLING */}

                <section className="min-w-0 space-y-3 rounded-lg border p-3">

                    <h3 className="text-sm font-semibold">
                        Billing and Capacity
                    </h3>

                    <div className="space-y-1.5">

                        <Label htmlFor="ddb-billing">
                            Billing Mode
                        </Label>

                        <select
                            id="ddb-billing"
                            className={selectClass}
                            value={form.billingMode}
                            onChange={event =>
                                updateField(
                                    "billingMode",
                                    event.target.value as DynamoDbBillingMode
                                )
                            }
                        >
                            <option value="PAY_PER_REQUEST">
                                On-demand
                            </option>

                            <option value="PROVISIONED">
                                Provisioned
                            </option>
                        </select>

                    </div>

                    {form.billingMode === "PROVISIONED" && (

                        <div className="grid grid-cols-2 gap-3">

                            <div className="min-w-0 space-y-1.5">

                                <Label htmlFor="ddb-read">
                                    Read Capacity (RCU)
                                </Label>

                                <Input
                                    id="ddb-read"
                                    type="number"
                                    min={1}
                                    step={1}
                                    value={form.readCapacityUnits ?? ""}
                                    onChange={event =>
                                        updateField(
                                            "readCapacityUnits",
                                            Number(event.target.value)
                                        )
                                    }
                                />

                            </div>

                            <div className="min-w-0 space-y-1.5">

                                <Label htmlFor="ddb-write">
                                    Write Capacity (WCU)
                                </Label>

                                <Input
                                    id="ddb-write"
                                    type="number"
                                    min={1}
                                    step={1}
                                    value={form.writeCapacityUnits ?? ""}
                                    onChange={event =>
                                        updateField(
                                            "writeCapacityUnits",
                                            Number(event.target.value)
                                        )
                                    }
                                />

                            </div>

                        </div>

                    )}

                    <div className="space-y-1.5">

                        <Label htmlFor="ddb-class">
                            Table Class
                        </Label>

                        <select
                            id="ddb-class"
                            className={selectClass}
                            value={form.tableClass}
                            onChange={event =>
                                updateField(
                                    "tableClass",
                                    event.target.value as DynamoDbTableClass
                                )
                            }
                        >

                            <option value="STANDARD">
                                Standard
                            </option>

                            <option value="STANDARD_INFREQUENT_ACCESS">
                                Standard Infrequent Access
                            </option>

                        </select>

                    </div>

                </section>

                {/* ADDITIONAL SETTINGS */}

                <section className="min-w-0 space-y-3 rounded-lg border p-3">

                    <h3 className="text-sm font-semibold">
                        Additional Settings
                    </h3>

                    <label className="flex items-start gap-3 rounded-md border p-3">

                        <input
                            type="checkbox"
                            className="mt-1 size-4 accent-primary"
                            checked={form.deletionProtectionEnabled}
                            onChange={event =>
                                updateField(
                                    "deletionProtectionEnabled",
                                    event.target.checked
                                )
                            }
                        />

                        <div>

                            <p className="text-sm font-medium">
                                Deletion Protection
                            </p>

                            <p className="text-xs text-muted-foreground">
                                Prevent accidental table deletion.
                            </p>

                        </div>

                    </label>

                    <label className="flex items-start gap-3 rounded-md border p-3">

                        <input
                            type="checkbox"
                            className="mt-1 size-4 accent-primary"
                            checked={form.streamEnabled}
                            onChange={event =>
                                updateField(
                                    "streamEnabled",
                                    event.target.checked
                                )
                            }
                        />

                        <div>

                            <p className="text-sm font-medium">
                                DynamoDB Streams
                            </p>

                            <p className="text-xs text-muted-foreground">
                                Capture changes to table items.
                            </p>

                        </div>

                    </label>

                    {form.streamEnabled && (

                        <div className="space-y-1.5">

                            <Label htmlFor="ddb-stream-view">
                                Stream View Type
                            </Label>

                            <select
                                id="ddb-stream-view"
                                className={selectClass}
                                value={form.streamViewType}
                                onChange={event =>
                                    updateField(
                                        "streamViewType",
                                        event.target.value as DynamoDbStreamViewType
                                    )
                                }
                            >
                                <option value="KEYS_ONLY">
                                    Keys Only
                                </option>

                                <option value="NEW_IMAGE">
                                    New Image
                                </option>

                                <option value="OLD_IMAGE">
                                    Old Image
                                </option>

                                <option value="NEW_AND_OLD_IMAGES">
                                    New and Old Images
                                </option>
                            </select>

                        </div>

                    )}

                </section>

                {/* BILLING WARNING */}

                <div className="flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">

                    <AlertTriangle className="size-4 shrink-0 text-amber-600" />

                    <p className="text-xs text-muted-foreground">
                        DynamoDB storage, capacity and additional features
                        may incur AWS charges. Creating a table does not
                        guarantee free-tier eligibility.
                    </p>

                </div>

            </fieldset>

            {error && (

                <div
                    role="alert"
                    className="mt-3 break-all rounded-md border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive"
                >
                    {error}
                </div>

            )}

        </AppModal>
    );
}