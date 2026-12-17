import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import type {
    AtlasConnectionType,
} from "../../common/types/atlas.enums";

import type {
    AtlasConnectionFormState,
} from "../hooks/useAtlasConnectionForm";

interface Props {
    form: AtlasConnectionFormState;
    disabled?: boolean;
    hasDiscoveredSrv?: boolean;
    uriConfigured?: boolean;
}

export default function AtlasConnectionDestinationForm({
    form,
    disabled = false,
    hasDiscoveredSrv = false,
    uriConfigured = false,
}: Props) {

    const { values, errors, setField } = form;

    return (
        <section className="space-y-4 rounded-lg border p-4">

            <h3 className="font-medium">
                Connection Destination
            </h3>

            <div className="space-y-2">

                <Label htmlFor="atlas-connection-type">
                    Connection Type
                </Label>

                <Select
                    value={values.connectionType}
                    disabled={disabled}
                    onValueChange={value =>
                        setField(
                            "connectionType",
                            value as AtlasConnectionType,
                        )
                    }
                >

                    <SelectTrigger id="atlas-connection-type">
                        <SelectValue />
                    </SelectTrigger>

                    <SelectContent>

                        <SelectItem value="ATLAS_SRV">
                            Atlas SRV
                        </SelectItem>

                        <SelectItem value="CUSTOM_URI">
                            Custom URI
                        </SelectItem>

                        <SelectItem value="HOST_PORT">
                            Host & Port
                        </SelectItem>

                    </SelectContent>

                </Select>

            </div>

            {values.connectionType === "HOST_PORT" ? (

                <div className="grid gap-4 sm:grid-cols-3">

                    <div className="space-y-2 sm:col-span-2">

                        <Label htmlFor="atlas-host">
                            Hostname
                        </Label>

                        <Input
                            id="atlas-host"
                            value={values.host}
                            disabled={disabled}
                            placeholder="cluster.example.mongodb.net"
                            onChange={event =>
                                setField("host", event.target.value)
                            }
                        />

                        {errors.host && (
                            <p className="text-xs text-destructive">
                                {errors.host}
                            </p>
                        )}

                    </div>

                    <div className="space-y-2">

                        <Label htmlFor="atlas-port">
                            Port
                        </Label>

                        <Input
                            id="atlas-port"
                            inputMode="numeric"
                            value={values.port}
                            disabled={disabled}
                            onChange={event =>
                                setField("port", event.target.value)
                            }
                        />

                        {errors.port && (
                            <p className="text-xs text-destructive">
                                {errors.port}
                            </p>
                        )}

                    </div>

                </div>

            ) : (

                <div className="space-y-2">

                    <Label htmlFor="atlas-uri">
                        Connection URI
                    </Label>

                    <Input
                        id="atlas-uri"
                        type="password"
                        autoComplete="new-password"
                        spellCheck={false}
                        value={values.connectionString}
                        disabled={disabled}
                        placeholder={
                            uriConfigured
                            && !form.requiresNewCredentials
                                ? "Saved URI configured"
                                : "mongodb+srv://..."
                        }
                        onChange={event =>
                            setField(
                                "connectionString",
                                event.target.value,
                            )
                        }
                    />

                    {errors.connectionString && (
                        <p className="text-xs text-destructive">
                            {errors.connectionString}
                        </p>
                    )}

                    {uriConfigured
                        && !form.requiresNewCredentials && (

                        <p className="text-xs text-muted-foreground">
                            Leave blank to retain the saved URI.
                        </p>

                    )}

                    {values.connectionType === "ATLAS_SRV"
                        && hasDiscoveredSrv
                        && values.authType !== "URI_EMBEDDED" && (

                        <p className="text-xs text-muted-foreground">
                            A new profile can use the discovered Atlas
                            SRV destination when this field is empty.
                        </p>

                    )}

                </div>

            )}

        </section>
    );
}
