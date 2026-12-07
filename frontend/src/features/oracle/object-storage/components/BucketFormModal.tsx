import { useState } from "react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { Input } from "@/components/ui/input";

import { Label } from "@/components/ui/label";

import { Checkbox } from "@/components/ui/checkbox";

import {

    Dialog,

    DialogContent,

    DialogHeader,

    DialogTitle,

    DialogDescription,

    DialogFooter,

} from "@/components/ui/dialog";

import {

    Select,

    SelectTrigger,

    SelectContent,

    SelectItem,

    SelectValue,

} from "@/components/ui/select";

import {

    useGetOracleTenanciesQuery,

    useGetOracleSubscribedRegionsQuery,

} from "../../tenancies";

import {

    useGetOracleCompartmentsByTenancyQuery,

} from "../../compartments";

import {

    useCreateOracleBucketMutation,

    useGetOracleNamespaceQuery,

} from "../api/oracleObjectStorageApi";

import {

    getErrorMessage,

} from "../../tenancies/utils/tenancy.utils";

interface Props {

    open: boolean;

    onClose: () => void;

    initialTenancyId?: string;
}

export default function BucketFormModal({

    open,

    onClose,

    initialTenancyId,

}: Props) {

    const [tenancyId, setTenancyId] =
        useState(initialTenancyId ?? "");

    const [compartmentId, setCompartmentId] =
        useState("");

    const [region, setRegion] = useState("");

    const [bucketName, setBucketName] =
        useState("");

    const [storageTier, setStorageTier] =
        useState<"Standard" | "Archive">("Standard");

    const [versioning, setVersioning] =
        useState(false);

    const [events, setEvents] =
        useState(false);

    const [confirmed, setConfirmed] =
        useState(false);

    const { data: tenancies = [] } =
        useGetOracleTenanciesQuery();

    const regionsQuery =
        useGetOracleSubscribedRegionsQuery(

            tenancyId,

            { skip: !tenancyId || !open },

        );

    const compartmentsQuery =
        useGetOracleCompartmentsByTenancyQuery(

            tenancyId,

            { skip: !tenancyId || !open },

        );

    const namespaceQuery =
        useGetOracleNamespaceQuery(

            { tenancyId, region },

            { skip: !tenancyId || !region || !open },

        );

    const [create, { isLoading }] =
        useCreateOracleBucketMutation();

    const regions =

        regionsQuery.currentData?.filter(

            item => item.status === "READY",

        ) ?? [];

    const compartments =

        compartmentsQuery.currentData?.filter(

            item =>

                item.lifecycleState === "ACTIVE" &&

                item.accessible !== false,

        ) ?? [];

    const valid =

        !!tenancyId &&

        !!region &&

        !!compartmentId &&

        /^[a-zA-Z0-9._-]{1,256}$/.test(bucketName) &&

        confirmed;

    async function handleCreate() {

        if (!valid || isLoading) return;

        try {

            await create({

                tenancyId,

                body: {

                    compartmentId,

                    region,

                    bucketName,

                    storageTier,

                    versioningEnabled: versioning,

                    objectEventsEnabled: events,

                },

            }).unwrap();

            toast.success("Bucket created successfully");

            onClose();

        } catch (error) {

            toast.error(

                getErrorMessage(error, "Bucket creation failed"),

            );
        }
    }

    return (

        <Dialog

            open={open}

            onOpenChange={value => {

                if (!value && !isLoading) onClose();

            }}

        >

            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">

                <DialogHeader>

                    <DialogTitle>Create Object Storage Bucket</DialogTitle>

                    <DialogDescription>

                        Create a private bucket in your Oracle tenancy.

                    </DialogDescription>

                </DialogHeader>

                <div className="space-y-4">

                    <div className="space-y-2">

                        <Label>Tenancy</Label>

                        <Select

                            value={tenancyId}

                            onValueChange={value => {

                                setTenancyId(value);

                                setRegion("");

                                setCompartmentId("");

                                setConfirmed(false);

                            }}

                        >

                            <SelectTrigger>

                                <SelectValue placeholder="Select tenancy" />

                            </SelectTrigger>

                            <SelectContent>

                                {tenancies.map(tenancy => (

                                    <SelectItem

                                        key={tenancy.tenancyId}

                                        value={tenancy.tenancyId}

                                    >

                                        {tenancy.accountName}

                                    </SelectItem>

                                ))}

                            </SelectContent>

                        </Select>

                    </div>

                    <div className="space-y-2">

                        <Label>Region</Label>

                        <Select

                            value={region}

                            onValueChange={setRegion}

                            disabled={!tenancyId}

                        >

                            <SelectTrigger>

                                <SelectValue placeholder="Select region" />

                            </SelectTrigger>

                            <SelectContent>

                                {regions.map(item => (

                                    <SelectItem

                                        key={item.regionName}

                                        value={item.regionName}

                                    >

                                        {item.regionName}

                                    </SelectItem>

                                ))}

                            </SelectContent>

                        </Select>

                    </div>

                    <div className="space-y-2">

                        <Label>Compartment</Label>

                        <Select

                            value={compartmentId}

                            onValueChange={setCompartmentId}

                            disabled={!tenancyId}

                        >

                            <SelectTrigger>

                                <SelectValue placeholder="Select compartment" />

                            </SelectTrigger>

                            <SelectContent>

                                {compartments.map(item => (

                                    <SelectItem

                                        key={item.compartmentId}

                                        value={item.compartmentId}

                                    >

                                        {item.name}

                                    </SelectItem>

                                ))}

                            </SelectContent>

                        </Select>

                    </div>

                    {namespaceQuery.currentData && (

                        <div className="rounded-lg bg-muted p-3 text-sm">

                            Namespace: {

                                namespaceQuery.currentData.namespace

                            }

                        </div>

                    )}

                    <div className="space-y-2">

                        <Label>Bucket Name</Label>

                        <Input

                            value={bucketName}

                            placeholder="my-development-bucket"

                            onChange={event =>
                                setBucketName(event.target.value)
                            }

                        />

                    </div>

                    <div className="space-y-2">

                        <Label>Storage Tier</Label>

                        <Select

                            value={storageTier}

                            onValueChange={value =>

                                setStorageTier(
                                    value as "Standard" | "Archive",
                                )

                            }

                        >

                            <SelectTrigger>

                                <SelectValue />

                            </SelectTrigger>

                            <SelectContent>

                                <SelectItem value="Standard">

                                    Standard — Immediate access

                                </SelectItem>

                                <SelectItem value="Archive">

                                    Archive — Restore before access

                                </SelectItem>

                            </SelectContent>

                        </Select>

                    </div>

                    <div className="rounded-lg border p-3 text-sm">

                        Access: Private

                        <br />

                        Encryption: Oracle-managed key

                    </div>

                    <label className="flex items-center gap-3">

                        <Checkbox

                            checked={versioning}

                            onCheckedChange={value =>
                                setVersioning(value === true)
                            }

                        />

                        Enable object versioning

                    </label>

                    <label className="flex items-center gap-3">

                        <Checkbox

                            checked={events}

                            onCheckedChange={value =>
                                setEvents(value === true)
                            }

                        />

                        Enable object events

                    </label>

                    <label className="flex items-start gap-3 text-sm">

                        <Checkbox

                            checked={confirmed}

                            onCheckedChange={value =>
                                setConfirmed(value === true)
                            }

                        />

                        I understand storage, retained versions, archive
                        retrieval and API usage may incur charges.

                    </label>

                </div>

                <DialogFooter>

                    <Button

                        variant="outline"

                        disabled={isLoading}

                        onClick={onClose}

                    >

                        Cancel

                    </Button>

                    <Button

                        disabled={!valid || isLoading}

                        onClick={() => void handleCreate()}

                    >

                        {isLoading ? "Creating..." : "Create Bucket"}

                    </Button>

                </DialogFooter>

            </DialogContent>

        </Dialog>
    );
}