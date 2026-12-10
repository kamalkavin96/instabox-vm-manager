import {

    useRef,

    useState,

} from "react";

import {

    AlertTriangle,

    Settings2,

    Loader2,

} from "lucide-react";

import AppModal from "@/components/common/AppModal";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import type {

    PostgresSettingChanges,

    PostgresSettingValues,

    PostgresSettingName,

} from "../postgresConfiguration.utils";


interface Props {

    serviceName: string;

    changes: PostgresSettingChanges;

    original: PostgresSettingValues;

    busy: boolean;

    onClose: () => void;

    onConfirm: (
        confirmation: string,
    ) => Promise<boolean>;

}


export function PostgresConfigurationUpdateDialog({

    serviceName,

    changes,

    original,

    busy,

    onClose,

    onConfirm,

}: Props) {

    const submitting = useRef(false);

    const [confirmation, setConfirmation] =
        useState("");

    const [acknowledged, setAcknowledged] =
        useState(false);


    const valid =

        confirmation === serviceName &&

        acknowledged &&

        Object.keys(changes).length > 0;


    async function handleConfirm() {

        if (
            !valid ||
            busy ||
            submitting.current
        ) return;


        submitting.current = true;


        try {

            const success =
                await onConfirm(confirmation);


            if (success) onClose();

        } finally {

            submitting.current = false;

        }
    }


    return (
        <AppModal
            open
            title="Update PostgreSQL Configuration"
            description={serviceName}
            icon={<Settings2 className="size-5" />}
            busy={busy}
            onClose={onClose}
            width={650}
            height={650}
            footer={

                <div className="flex justify-end gap-2">

                    <Button
                        variant="outline"
                        disabled={busy}
                        onClick={onClose}
                    >
                        Cancel
                    </Button>

                    <Button
                        disabled={!valid || busy}
                        onClick={handleConfirm}
                    >

                        {busy && (

                            <Loader2 className="size-4 animate-spin" />

                        )}

                        Apply Configuration

                    </Button>

                </div>

            }
        >

            <div className="space-y-5">

                <div className="flex gap-3 rounded-md border border-amber-500/30 bg-amber-500/5 p-4">

                    <AlertTriangle className="size-5 shrink-0 text-amber-600" />

                    <p className="text-sm">

                        Configuration changes may affect
                        database performance, active queries
                        or service availability.

                    </p>

                </div>


                <div className="space-y-2">

                    <h3 className="text-sm font-semibold">
                        Pending Changes
                    </h3>


                    {Object.entries(changes).map(
                        ([name, value]) => (

                            <div
                                key={name}
                                className="space-y-2 rounded-md border p-3"
                            >

                                <p className="break-all font-mono text-xs">
                                    {name}
                                </p>

                                <div className="flex items-center gap-3 text-sm">

                                    <span className="text-muted-foreground">
                                        {
                                            original[
                                                name as PostgresSettingName
                                            ] ?? "Not configured"
                                        }
                                    </span>

                                    <span>→</span>

                                    <span className="font-semibold text-primary">
                                        {value}
                                    </span>

                                </div>

                            </div>

                        ),
                    )}

                </div>


                <div className="space-y-2">

                    <Label htmlFor="pg-config-confirmation">
                        Type the service name to confirm
                    </Label>

                    <div className="break-all rounded-md border bg-muted p-3 font-mono text-sm">
                        {serviceName}
                    </div>

                    <Input
                        id="pg-config-confirmation"
                        value={confirmation}
                        disabled={busy}
                        autoComplete="off"
                        spellCheck={false}
                        onChange={(event) =>
                            setConfirmation(event.target.value)
                        }
                    />

                </div>


                <Label className="flex items-start gap-2">

                    <input
                        type="checkbox"
                        checked={acknowledged}
                        disabled={busy}
                        className="mt-0.5 size-4 accent-primary"
                        onChange={(event) =>
                            setAcknowledged(event.target.checked)
                        }
                    />

                    I understand the potential impact of these changes.

                </Label>

            </div>

        </AppModal>
    );
}