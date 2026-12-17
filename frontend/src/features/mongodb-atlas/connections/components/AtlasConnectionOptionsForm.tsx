import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

import type {
    AtlasConnectionFormState,
} from "../hooks/useAtlasConnectionForm";

interface Props {
    form: AtlasConnectionFormState;
    disabled?: boolean;
    isExistingDefault?: boolean;
}

export default function AtlasConnectionOptionsForm({
    form,
    disabled = false,
    isExistingDefault = false,
}: Props) {

    const { values, errors, setField } = form;

    return (
        <section className="space-y-4 rounded-lg border p-4">

            <h3 className="font-medium">
                Connection Options
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">

                <div className="space-y-2">

                    <Label htmlFor="atlas-database">
                        Database Name
                    </Label>

                    <Input
                        id="atlas-database"
                        disabled={disabled}
                        placeholder="Optional database"
                        value={values.databaseName}
                        onChange={event =>
                            setField(
                                "databaseName",
                                event.target.value,
                            )
                        }
                    />

                </div>

                {values.authType === "USERNAME_PASSWORD" && (

                    <div className="space-y-2">

                        <Label htmlFor="atlas-auth-db">
                            Authentication Database
                        </Label>

                        <Input
                            id="atlas-auth-db"
                            disabled={disabled}
                            placeholder="admin (default)"
                            value={values.authDatabase}
                            onChange={event =>
                                setField(
                                    "authDatabase",
                                    event.target.value,
                                )
                            }
                        />

                    </div>

                )}

                <div className="space-y-2">

                    <Label htmlFor="atlas-replica-set">
                        Replica Set
                    </Label>

                    <Input
                        id="atlas-replica-set"
                        disabled={disabled}
                        placeholder="Optional replica set"
                        value={values.replicaSet}
                        onChange={event =>
                            setField(
                                "replicaSet",
                                event.target.value,
                            )
                        }
                    />

                </div>

            </div>

            <div className="flex items-center justify-between gap-4 rounded-lg border p-3">

                <div className="space-y-1">

                    <Label htmlFor="atlas-tls">
                        TLS Encryption
                    </Label>

                    <p className="text-xs text-muted-foreground">
                        Secure transport is required.
                    </p>

                </div>

                <Switch
                    id="atlas-tls"
                    checked={values.tlsEnabled}
                    disabled={disabled || values.tlsEnabled}
                    onCheckedChange={value =>
                        setField("tlsEnabled", value)
                    }
                />

            </div>

            {errors.tlsEnabled && (
                <p className="text-xs text-destructive">
                    {errors.tlsEnabled}
                </p>
            )}

            <div className="flex items-center justify-between gap-4 rounded-lg border p-3">

                <div className="space-y-1">

                    <Label htmlFor="atlas-default">
                        Default Connection
                    </Label>

                    <p className="text-xs text-muted-foreground">

                        {isExistingDefault
                            ? "This is the current default profile."
                            : "Use this profile as the cluster default."}

                    </p>

                </div>

                <Switch
                    id="atlas-default"
                    checked={values.defaultConnection}
                    disabled={disabled || isExistingDefault}
                    onCheckedChange={value =>
                        setField("defaultConnection", value)
                    }
                />

            </div>

        </section>
    );
}
