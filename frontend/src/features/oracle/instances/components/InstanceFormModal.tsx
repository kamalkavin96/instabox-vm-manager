import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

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
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    useCreateOracleInstanceMutation,
    useGetOracleAvailabilityDomainsQuery,
    useGetOracleFaultDomainsQuery,
    useGetOracleShapesQuery,
    useGetOracleImagesQuery,
    useGetOracleVcnsQuery,
    useGetOracleSubnetsQuery,
} from "../api/oracleInstanceApi";

import type {
    InstanceScope,
} from "../types/instance.types";

import {
    getErrorMessage,
} from "../../tenancies/utils/tenancy.utils";

interface Props extends InstanceScope {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export default function InstanceFormModal({
    open,
    onOpenChange,
    tenancyId,
    compartmentId,
    region,
}: Props) {

    const [name, setName] = useState("");
    const [ad, setAd] = useState("");
    const [faultDomain, setFaultDomain] = useState("");
    const [shape, setShape] = useState("");
    const [imageId, setImageId] = useState("");
    const [vcnId, setVcnId] = useState("");
    const [subnetId, setSubnetId] = useState("");

    const [ocpus, setOcpus] = useState("1");
    const [memory, setMemory] = useState("6");
    const [bootSize, setBootSize] = useState("50");

    const [publicIp, setPublicIp] = useState(false);
    const [sshKey, setSshKey] = useState("");
    const [confirmed, setConfirmed] = useState(false);

    const scope = {
        tenancyId,
        compartmentId,
        region,
    };

    const enabled =
        open &&
        Boolean(tenancyId && compartmentId && region);

    const domainsQuery =
        useGetOracleAvailabilityDomainsQuery(
            { tenancyId, region },
            { skip: !enabled },
        );

    const faultsQuery =
        useGetOracleFaultDomainsQuery(
            {
                tenancyId,
                region,
                availabilityDomain: ad,
            },
            { skip: !enabled || !ad },
        );

    const shapesQuery =
        useGetOracleShapesQuery(
            {
                ...scope,
                availabilityDomain: ad || undefined,
            },
            { skip: !enabled || !ad },
        );

    const imagesQuery =
        useGetOracleImagesQuery(
            {
                ...scope,
                shape: shape || undefined,
            },
            { skip: !enabled || !shape },
        );

    const vcnsQuery =
        useGetOracleVcnsQuery(scope, {
            skip: !enabled,
        });

    const subnetsQuery =
        useGetOracleSubnetsQuery(
            { ...scope, vcnId },
            { skip: !enabled || !vcnId },
        );

    const [create, { isLoading }] =
        useCreateOracleInstanceMutation();

    const selectedShape =
        shapesQuery.currentData?.find(
            (item) => item.shape === shape,
        );

    const selectedSubnet =
        subnetsQuery.currentData?.find(
            (item) => item.id === subnetId,
        );

    const flexible = selectedShape?.isFlexible === true;

    useEffect(() => {

        if (!open) return;

        setName("");
        setAd("");
        setFaultDomain("");
        setShape("");
        setImageId("");
        setVcnId("");
        setSubnetId("");
        setSshKey("");
        setConfirmed(false);
        setPublicIp(false);

    }, [open, tenancyId, compartmentId, region]);

    async function handleCreate() {

        if (!confirmed) return;

        if (!name.trim() || !ad || !shape ||
            !imageId || !subnetId || !sshKey.trim()) {

            toast.error("Complete all required fields");
            return;
        }

        if (!Number.isFinite(Number(bootSize)) ||
            Number(bootSize) <= 0) {

            toast.error("Enter a valid boot volume size");
            return;
        }

        if (flexible && (
            Number(ocpus) <= 0 ||
            Number(memory) <= 0 ||
            !Number.isFinite(Number(ocpus)) ||
            !Number.isFinite(Number(memory))
        )) {

            toast.error("Invalid CPU or memory configuration");
            return;
        }

        if (flexible && selectedShape?.ocpuOptions) {

            const { min, max } = selectedShape.ocpuOptions;

            if (Number(ocpus) < min || Number(ocpus) > max) {

                toast.error(`OCPUs must be between ${min} and ${max}`);
                return;
            }
        }

        try {

            await create({
                tenancyId,

                body: {
                    compartmentId,
                    region,
                    displayName: name.trim(),
                    availabilityDomain: ad,
                    faultDomain: faultDomain || undefined,
                    shape,
                    imageId,
                    subnetId,
                    assignPublicIp:
                        publicIp &&
                        !selectedSubnet?.prohibitPublicIpOnVnic,
                    sshPublicKey: sshKey.trim(),
                    bootVolumeSizeInGBs: Number(bootSize),

                    ...(flexible ? {
                        ocpus: Number(ocpus),
                        memoryInGBs: Number(memory),
                    } : {}),
                },
            }).unwrap();

            toast.success("Instance launch accepted");

            onOpenChange(false);

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Instance creation failed"),
            );
        }
    }

    const catalogError =
        domainsQuery.isError ||
        faultsQuery.isError ||
        shapesQuery.isError ||
        imagesQuery.isError ||
        vcnsQuery.isError ||
        subnetsQuery.isError;

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                if (!isLoading) onOpenChange(value);
            }}
        >

            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">

                <DialogHeader>

                    <DialogTitle>
                        Create Oracle Compute Instance
                    </DialogTitle>

                    <DialogDescription>
                        Launch an OCI virtual machine in {region}.
                    </DialogDescription>

                </DialogHeader>

                <fieldset
                    disabled={isLoading}
                    className="space-y-5"
                >

                    <div className="space-y-2">

                        <Label>Instance Name</Label>

                        <Input
                            value={name}
                            placeholder="oracle-vm-1"
                            onChange={(e) => setName(e.target.value)}
                        />

                    </div>

                    <CatalogSelect
                        label="Availability Domain"
                        value={ad}
                        options={(domainsQuery.currentData ?? []).map(
                            (item) => ({
                                value: item.name,
                                label: item.name,
                            }),
                        )}
                        loading={domainsQuery.isFetching}
                        onChange={(value) => {
                            setAd(value);
                            setFaultDomain("");
                            setShape("");
                            setImageId("");
                            setSubnetId("");
                        }}
                    />

                    <CatalogSelect
                        label="Fault Domain (Optional)"
                        value={faultDomain}
                        options={[
                            {
                                value: "automatic",
                                label: "Automatic",
                            },
                            ...(faultsQuery.currentData ?? []).map(
                                (item) => ({
                                    value: item.name,
                                    label: item.name,
                                }),
                            ),
                        ]}
                        loading={faultsQuery.isFetching}
                        onChange={(value) =>
                            setFaultDomain(
                                value === "automatic" ? "" : value,
                            )
                        }
                    />

                    <CatalogSelect
                        label="Compute Shape"
                        value={shape}
                        loading={shapesQuery.isFetching}
                        options={(shapesQuery.currentData ?? []).map(
                            (item) => ({
                                value: item.shape,
                                label: item.shape,
                            }),
                        )}
                        onChange={(value) => {

                            setShape(value);
                            setImageId("");

                            const selected =
                                shapesQuery.currentData?.find(
                                    (item) => item.shape === value,
                                );

                            if (selected) {

                                setOcpus(String(selected.ocpus));
                                setMemory(String(selected.memoryInGBs));
                            }
                        }}
                    />

                    {selectedShape && (

                        <div className="rounded-lg border bg-muted/30 p-3 text-sm">

                            {selectedShape.processorDescription}

                        </div>

                    )}

                    {flexible && (

                        <div className="grid grid-cols-2 gap-4">

                            <div className="space-y-2">

                                <Label>OCPUs</Label>

                                <Input
                                    type="number"
                                    min={0.1}
                                    step="any"
                                    value={ocpus}
                                    onChange={(e) =>
                                        setOcpus(e.target.value)
                                    }
                                />

                            </div>

                            <div className="space-y-2">

                                <Label>Memory (GB)</Label>

                                <Input
                                    type="number"
                                    min={1}
                                    step="any"
                                    value={memory}
                                    onChange={(e) =>
                                        setMemory(e.target.value)
                                    }
                                />

                            </div>

                        </div>

                    )}

                    <CatalogSelect
                        label="Operating System Image"
                        value={imageId}
                        loading={imagesQuery.isFetching}
                        options={(imagesQuery.currentData ?? []).map(
                            (item) => ({
                                value: item.id,
                                label: item.displayName,
                            }),
                        )}
                        onChange={setImageId}
                    />

                    <CatalogSelect
                        label="Virtual Cloud Network"
                        value={vcnId}
                        loading={vcnsQuery.isFetching}
                        options={(vcnsQuery.currentData ?? []).map(
                            (item) => ({
                                value: item.id,
                                label: item.displayName,
                            }),
                        )}
                        onChange={(value) => {
                            setVcnId(value);
                            setSubnetId("");
                            setPublicIp(false);
                        }}
                    />

                    <CatalogSelect
                        label="Subnet"
                        value={subnetId}
                        loading={subnetsQuery.isFetching}
                        options={(subnetsQuery.currentData ?? [])
                            .filter((item) =>
                                !item.availabilityDomain ||
                                item.availabilityDomain === ad,
                            )
                            .map((item) => ({
                                value: item.id,
                                label:
                                    `${item.displayName} (${item.cidrBlock})`,
                            }))}
                        onChange={(value) => {
                            setSubnetId(value);
                            setPublicIp(false);
                        }}
                    />

                    <div className="flex items-center justify-between rounded-lg border p-4">

                        <div>

                            <Label>Assign Public IP</Label>

                            <p className="text-xs text-muted-foreground">
                                Requires a compatible subnet and network rules.
                            </p>

                        </div>

                        <Switch
                            checked={publicIp}
                            disabled={
                                !subnetId ||
                                selectedSubnet?.prohibitPublicIpOnVnic
                            }
                            onCheckedChange={setPublicIp}
                        />

                    </div>

                    <div className="space-y-2">

                        <Label>Boot Volume Size (GB)</Label>

                        <Input
                            type="number"
                            min={1}
                            value={bootSize}
                            onChange={(e) =>
                                setBootSize(e.target.value)
                            }
                        />

                    </div>

                    <div className="space-y-2">

                        <Label>SSH Public Key</Label>

                        <Textarea
                            rows={4}
                            className="font-mono text-xs"
                            placeholder="ssh-ed25519 AAAA..."
                            value={sshKey}
                            onChange={(e) =>
                                setSshKey(e.target.value)
                            }
                        />

                        <p className="text-xs text-muted-foreground">
                            Provide your public key, not your private key.
                        </p>

                    </div>

                    {catalogError && (

                        <p className="text-sm text-destructive">
                            One or more OCI catalogs could not be loaded.
                            Check your IAM permissions and region.
                        </p>

                    )}

                    <label className="flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-sm">

                        <input
                            type="checkbox"
                            checked={confirmed}
                            onChange={(e) =>
                                setConfirmed(e.target.checked)
                            }
                        />

                        I understand that launching this instance may incur
                        compute, storage and networking charges.

                    </label>

                </fieldset>

                <DialogFooter>

                    <Button
                        variant="outline"
                        disabled={isLoading}
                        onClick={() => onOpenChange(false)}
                    >
                        Cancel
                    </Button>

                    <Button
                        disabled={
                            isLoading ||
                            !confirmed ||
                            !selectedShape ||
                            !selectedSubnet
                        }
                        onClick={() => void handleCreate()}
                    >

                        {isLoading && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        Launch Instance

                    </Button>

                </DialogFooter>

            </DialogContent>

        </Dialog>
    );
}

function CatalogSelect({
    label,
    value,
    options,
    loading,
    onChange,
}: {
    label: string;
    value: string;
    options: { value: string; label: string }[];
    loading?: boolean;
    onChange: (value: string) => void;
}) {

    return (
        <div className="space-y-2">

            <Label>{label}</Label>

            <Select
                value={value}
                onValueChange={onChange}
                disabled={loading || options.length === 0}
            >

                <SelectTrigger className="w-full">

                    <SelectValue
                        placeholder={
                            loading
                                ? "Loading..."
                                : `Select ${label}`
                        }
                    />

                </SelectTrigger>

                <SelectContent>

                    {options.map((item) => (

                        <SelectItem
                            key={item.value}
                            value={item.value}
                        >
                            {item.label}
                        </SelectItem>

                    ))}

                </SelectContent>

            </Select>

        </div>
    );
}