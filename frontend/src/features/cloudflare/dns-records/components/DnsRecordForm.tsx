import { useEffect } from "react";

import {
    Controller,
    useForm,
    useWatch,
} from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import {
    Cloud,
    Loader2,
    Save,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    DNS_RECORD_TYPES,
    type CloudflareDnsRecord,
    type DnsRecordRequest,
    type DnsRecordType,
} from "../types/dns-record.types";

import {
    dnsRecordSchema,
    type DnsRecordFormValues,
} from "../schemas/dns-record.schema";

import {
    DNS_TTL_OPTIONS,
    DNS_CONTENT_PLACEHOLDERS,
    DNS_RECORD_DESCRIPTIONS,
    DNS_STRUCTURED_FIELDS,
    isProxiableType,
    isStructuredType,
    isTunnelDnsRecord,
    normalizeDnsName,
    isNameInsideZone,
} from "../utils/dns-record.utils";

interface DnsRecordFormProps {

    zoneName: string;

    record?: CloudflareDnsRecord;

    loading?: boolean;

    onSubmit: (
        body: DnsRecordRequest
    ) => Promise<void>;

    onCancel: () => void;
}

function getDefaultValues(
    record?: CloudflareDnsRecord
): DnsRecordFormValues {

    const data: Record<string, string | number> = {};

    for (const [key, value] of Object.entries(
        record?.data ?? {}
    )) {

        if (
            typeof value === "string"
            || typeof value === "number"
        ) {

            data[key] = value;
        }
    }

    const supportedType = DNS_RECORD_TYPES.find(
        (type) => type === record?.type
    );

    return {

        type: supportedType ?? "A",

        name: record?.name ?? "",

        content: record?.content ?? "",

        ttl: record?.ttl ?? 1,

        proxied: record?.proxied ?? false,

        priority: record?.priority ?? 10,

        comment: record?.comment ?? "",

        tags: (record?.tags ?? []).join("\n"),

        data,

    };
}

export function DnsRecordForm({

    zoneName,

    record,

    loading = false,

    onSubmit,

    onCancel,

}: DnsRecordFormProps) {

    const {

        register,

        control,

        handleSubmit,

        setValue,

        setError,

        formState: { errors },

    } = useForm<DnsRecordFormValues>({

        resolver: zodResolver(dnsRecordSchema),

        defaultValues: getDefaultValues(record),

    });

    const type = useWatch({
        control,
        name: "type",
    });

    const name = useWatch({
        control,
        name: "name",
    });

    const proxied = useWatch({
        control,
        name: "proxied",
    });

    const structured = isStructuredType(type);

    const tunnelRecord = record
        ? isTunnelDnsRecord(record)
        : false;

    const proxySupported =
        isProxiableType(type)
        && (!record || record.proxiable === true);

    const fields = DNS_STRUCTURED_FIELDS[type] ?? [];

    useEffect(() => {

        if (!proxySupported) {

            setValue("proxied", false);
        }

    }, [proxySupported, setValue]);

    useEffect(() => {

        if (proxied) {

            setValue("ttl", 1);
        }

    }, [proxied, setValue]);

    const submitForm = async (
        values: DnsRecordFormValues
    ) => {

        // A trailing dot indicates an absolute DNS name.
        const normalizedName = values.name.endsWith(".")
            ? values.name.slice(0, -1).toLowerCase()
            : normalizeDnsName(values.name, zoneName);

        if (
            normalizedName.length > 253
            || !isNameInsideZone(normalizedName, zoneName)
        ) {

            setError("name", {

                message: "Record must belong to the selected zone",

            });

            return;
        }

        const body: DnsRecordRequest = {

            type: values.type,

            name: normalizedName,

            ttl: values.proxied ? 1 : values.ttl,

            comment: values.comment.trim(),

            tags: [

                ...new Set(
                    values.tags
                        .split(/[\n,]+/)
                        .map((tag) => tag.trim())
                        .filter(Boolean)
                ),

            ],

        };

        if (isProxiableType(values.type)) {

            body.proxied = values.proxied;
        }

        if (values.type === "MX") {

            body.priority = values.priority;
        }

        if (isStructuredType(values.type)) {

            // Preserve any existing structured fields
            // that are not exposed in the form.

            const data: Record<string, unknown> = {

                ...(record?.data ?? {}),

            };

            for (const field of fields) {

                const value = values.data[field.name];

                data[field.name] =
                    field.type === "number"
                        ? Number(value)
                        : String(value ?? "");

            }

            body.data = data;

        } else {

            // Preserve TXT content exactly as entered.

            body.content = values.type === "TXT"
                ? values.content
                : values.content.trim();

        }

        await onSubmit(body);
    };

    return (

        <form
            onSubmit={handleSubmit(submitForm)}
            className="space-y-5"
        >

            {/* RECORD TYPE */}

            <div className="space-y-2">

                <Label>Record Type</Label>

                <Controller
                    control={control}
                    name="type"
                    render={({ field }) => (

                        <Select
                            value={field.value}
                            disabled={loading || Boolean(record)}
                            onValueChange={(value) => {

                                field.onChange(
                                    value as DnsRecordType
                                );

                                setValue("content", "");

                                setValue("data", {});

                                setValue("priority", 10);

                                if (!isProxiableType(value)) {

                                    setValue("proxied", false);
                                }

                            }}
                        >

                            <SelectTrigger className="w-full">

                                <SelectValue />

                            </SelectTrigger>

                            <SelectContent>

                                {DNS_RECORD_TYPES.map((item) => (

                                    <SelectItem
                                        key={item}
                                        value={item}
                                    >
                                        {item}
                                    </SelectItem>

                                ))}

                            </SelectContent>

                        </Select>

                    )}
                />

                <p className="text-xs text-muted-foreground">

                    {DNS_RECORD_DESCRIPTIONS[type]}

                </p>

            </div>

            {/* RECORD NAME */}

            <div className="space-y-2">

                <Label htmlFor="dns-name">

                    Name

                </Label>

                <Input
                    id="dns-name"
                    placeholder="@ or api or api.example.com"
                    disabled={loading}
                    {...register("name")}
                />

                {name && (

                    <p className="break-all text-xs text-muted-foreground">

                        Hostname: {

                            name.endsWith(".")
                                ? name.slice(0, -1)
                                : normalizeDnsName(name, zoneName)

                        }

                    </p>

                )}

                {errors.name && (

                    <p className="text-xs text-destructive">

                        {errors.name.message}

                    </p>

                )}

            </div>

            {/* NORMAL CONTENT */}

            {!structured && (

                <div className="space-y-2">

                    <Label htmlFor="dns-content">

                        {type === "A"
                            ? "IPv4 Address"
                            : type === "AAAA"
                                ? "IPv6 Address"
                                : type === "MX"
                                    ? "Mail Server"
                                    : "Content"
                        }

                    </Label>

                    {type === "TXT" ? (

                        <Textarea
                            id="dns-content"
                            rows={4}
                            placeholder="Enter TXT record content"
                            disabled={loading}
                            {...register("content")}
                        />

                    ) : (

                        <Input
                            id="dns-content"
                            placeholder={
                                DNS_CONTENT_PLACEHOLDERS[type]
                            }
                            disabled={loading || tunnelRecord}
                            {...register("content")}
                        />

                    )}

                    {errors.content && (

                        <p className="text-xs text-destructive">

                            {errors.content.message}

                        </p>

                    )}

                </div>

            )}

            {/* MX PRIORITY */}

            {type === "MX" && (

                <div className="space-y-2">

                    <Label htmlFor="dns-priority">

                        Priority

                    </Label>

                    <Input
                        id="dns-priority"
                        type="number"
                        min={0}
                        max={65535}
                        disabled={loading}
                        {...register("priority", {
                            valueAsNumber: true,
                        })}
                    />

                    <p className="text-xs text-muted-foreground">

                        Lower numbers have higher preference.

                    </p>

                    {errors.priority && (

                        <p className="text-xs text-destructive">

                            {errors.priority.message}

                        </p>

                    )}

                </div>

            )}

            {/* STRUCTURED RECORD FIELDS */}

            {structured && (

                <div className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2">

                    {fields.map((field) => (

                        <div
                            key={`${type}:${field.name}`}
                            className="space-y-2"
                        >

                            <Label htmlFor={`dns-data-${field.name}`}>

                                {field.label}

                            </Label>

                            <Controller
                                control={control}
                                name={`data.${field.name}`}
                                render={({ field: input }) => (

                                    <Input
                                        id={`dns-data-${field.name}`}
                                        type={field.type}
                                        min={field.min}
                                        max={field.max}
                                        placeholder={field.placeholder}
                                        disabled={loading}
                                        value={input.value ?? ""}
                                        onBlur={input.onBlur}
                                        onChange={(event) => {

                                            const value =
                                                event.target.value;

                                            input.onChange(

                                                field.type === "number"
                                                && value !== ""
                                                    ? Number(value)
                                                    : value

                                            );

                                        }}
                                    />

                                )}
                            />

                            {errors.data?.[field.name] && (

                                <p className="text-xs text-destructive">

                                    {errors.data[field.name]?.message}

                                </p>

                            )}

                        </div>

                    ))}

                </div>

            )}

            {/* PROXY STATUS */}

            {proxySupported && (

                <div className="flex items-center justify-between gap-4 rounded-lg border p-4">

                    <div>

                        <p className="flex items-center gap-2 font-medium">

                            <Cloud
                                className={
                                    proxied
                                        ? "size-5 text-orange-500"
                                        : "size-5 text-muted-foreground"
                                }
                            />

                            {proxied ? "Proxied" : "DNS Only"}

                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">

                            {proxied
                                ? "Route supported traffic through Cloudflare."
                                : "Resolve directly to the configured destination."
                            }

                        </p>

                    </div>

                    <Controller
                        control={control}
                        name="proxied"
                        render={({ field }) => (

                            <Switch
                                checked={field.value}
                                disabled={loading || tunnelRecord}
                                onCheckedChange={field.onChange}
                            />

                        )}
                    />

                </div>

            )}

            {/* TTL */}

            <div className="space-y-2">

                <Label>TTL</Label>

                <Controller
                    control={control}
                    name="ttl"
                    render={({ field }) => {

                        const predefined = DNS_TTL_OPTIONS.some(
                            (option) => option.value === field.value
                        );

                        return (

                            <div className="space-y-2">

                                <Select
                                    value={
                                        predefined
                                            ? String(field.value)
                                            : "custom"
                                    }
                                    disabled={loading || proxied}
                                    onValueChange={(value) =>
                                        field.onChange(
                                            value === "custom"
                                                ? 600
                                                : Number(value)
                                        )
                                    }
                                >

                                    <SelectTrigger className="w-full">

                                        <SelectValue />

                                    </SelectTrigger>

                                    <SelectContent>

                                        {DNS_TTL_OPTIONS.map((option) => (

                                            <SelectItem
                                                key={option.value}
                                                value={String(option.value)}
                                            >

                                                {option.label}

                                            </SelectItem>

                                        ))}

                                        <SelectItem value="custom">

                                            Custom TTL

                                        </SelectItem>

                                    </SelectContent>

                                </Select>

                                {!proxied && (

                                    <Input
                                        type="number"
                                        min={1}
                                        max={86400}
                                        value={Number.isNaN(field.value)
                                            ? ""
                                            : field.value}
                                        disabled={loading}
                                        onChange={(event) =>
                                            field.onChange(
                                                event.target.valueAsNumber
                                            )
                                        }
                                    />

                                )}

                            </div>

                        );

                    }}
                />

                {proxied && (

                    <p className="text-xs text-muted-foreground">

                        Proxied records use automatic TTL.

                    </p>

                )}

                {errors.ttl && (

                    <p className="text-xs text-destructive">

                        {errors.ttl.message}

                    </p>

                )}

            </div>

            {/* COMMENT */}

            <div className="space-y-2">

                <Label htmlFor="dns-comment">

                    Comment

                </Label>

                <Textarea
                    id="dns-comment"
                    rows={2}
                    placeholder="Optional description"
                    disabled={loading}
                    {...register("comment")}
                />

            </div>

            {/* TAGS */}

            <div className="space-y-2">

                <Label htmlFor="dns-tags">

                    Tags

                </Label>

                <Textarea
                    id="dns-tags"
                    rows={2}
                    placeholder={"environment:production\nservice:backend"}
                    disabled={loading}
                    {...register("tags")}
                />

                <p className="text-xs text-muted-foreground">

                    Enter one tag per line using name:value format.

                </p>

            </div>

            {/* ACTIONS */}

            <div className="flex justify-end gap-2 border-t pt-4">

                <Button
                    type="button"
                    variant="outline"
                    disabled={loading}
                    onClick={onCancel}
                >

                    Cancel

                </Button>

                <Button
                    type="submit"
                    disabled={loading}
                >

                    {loading
                        ? <Loader2 className="size-4 animate-spin" />
                        : <Save className="size-4" />
                    }

                    {record ? "Save Changes" : "Create Record"}

                </Button>

            </div>

        </form>

    );
}