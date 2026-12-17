import {
    Alert,
    AlertDescription,
} from "@/components/ui/alert";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import AtlasConnectionDestinationForm
    from "./AtlasConnectionDestinationForm";

import AtlasConnectionCredentialsForm
    from "./AtlasConnectionCredentialsForm";

import AtlasConnectionOptionsForm
    from "./AtlasConnectionOptionsForm";

import type {
    AtlasConnectionFormState,
} from "../hooks/useAtlasConnectionForm";

import type {
    AtlasConnectionResponse,
} from "../types/atlasConnection.types";

interface Props {
    form: AtlasConnectionFormState;
    existing?: AtlasConnectionResponse;
    disabled?: boolean;
    hasDiscoveredSrv?: boolean;
}

export default function AtlasConnectionForm({
    form,
    existing,
    disabled = false,
    hasDiscoveredSrv = false,
}: Props) {

    const { values, errors, setField } = form;

    return (
        <div className="space-y-4">

            <section className="space-y-4 rounded-lg border p-4">

                <h3 className="font-medium">
                    General Information
                </h3>

                <div className="space-y-2">

                    <Label htmlFor="atlas-connection-name">
                        Connection Name *
                    </Label>

                    <Input
                        id="atlas-connection-name"
                        value={values.connectionName}
                        disabled={disabled}
                        maxLength={100}
                        placeholder="Production Database"
                        onChange={event =>
                            setField(
                                "connectionName",
                                event.target.value,
                            )
                        }
                    />

                    {errors.connectionName && (
                        <p className="text-xs text-destructive">
                            {errors.connectionName}
                        </p>
                    )}

                </div>

                <div className="space-y-2">

                    <Label htmlFor="atlas-description">
                        Description
                    </Label>

                    <Textarea
                        id="atlas-description"
                        value={values.description}
                        disabled={disabled}
                        maxLength={500}
                        rows={2}
                        placeholder="Optional description"
                        onChange={event =>
                            setField(
                                "description",
                                event.target.value,
                            )
                        }
                    />

                    {errors.description && (
                        <p className="text-xs text-destructive">
                            {errors.description}
                        </p>
                    )}

                </div>

            </section>

            {existing && form.requiresNewCredentials && (

                <Alert>

                    <AlertDescription>

                        Connection settings have changed.
                        Re-enter the required URI and credentials.
                        Existing secrets will not be reused for
                        a changed destination.

                    </AlertDescription>

                </Alert>

            )}

            <AtlasConnectionDestinationForm
                form={form}
                disabled={disabled}
                hasDiscoveredSrv={hasDiscoveredSrv}
                uriConfigured={
                    existing?.connectionStringConfigured ?? false
                }
            />

            <AtlasConnectionCredentialsForm
                form={form}
                disabled={disabled}
                passwordConfigured={
                    existing?.passwordConfigured ?? false
                }
            />

            <AtlasConnectionOptionsForm
                form={form}
                disabled={disabled}
                isExistingDefault={
                    existing?.defaultConnection ?? false
                }
            />

        </div>
    );
}
