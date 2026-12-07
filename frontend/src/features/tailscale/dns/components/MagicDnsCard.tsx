import { Globe, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Switch } from "@/components/ui/switch";

import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
    CardContent,
} from "@/components/ui/card";

import {
    useUpdateTailscaleDnsPreferencesMutation,
} from "../api/tailscaleDnsApi";

interface Props {
    accountId: number;
    enabled: boolean;
    disabled?: boolean;
}

export default function MagicDnsCard({
    accountId,
    enabled,
    disabled,
}: Props) {

    const [updatePreferences, { isLoading }] =
        useUpdateTailscaleDnsPreferencesMutation();

    const handleChange = async (value: boolean) => {

        if (
            !value &&
            !window.confirm(
                "Disable MagicDNS? Tailnet device names may stop resolving."
            )
        ) return;

        try {

            await updatePreferences({

                accountId,

                body: {
                    magicDNS: value,
                },

            }).unwrap();

            toast.success(
                value
                    ? "MagicDNS enabled"
                    : "MagicDNS disabled"
            );

        } catch {

            toast.error(
                "Unable to confirm DNS update. Synchronize before retrying."
            );
        }
    };

    return (
        <Card>

            <CardHeader>

                <CardTitle className="flex items-center gap-2">

                    <Globe className="size-5" />

                    MagicDNS

                </CardTitle>

                <CardDescription>
                    Automatically resolve device names within your Tailnet.
                </CardDescription>

            </CardHeader>

            <CardContent>

                <div className="flex items-center justify-between gap-4 rounded-lg border p-4">

                    <div>

                        <p className="font-medium">
                            Enable MagicDNS
                        </p>

                        <p className="mt-1 text-sm text-muted-foreground">
                            Access machines using their DNS names.
                        </p>

                    </div>

                    <div className="flex items-center gap-2">

                        {isLoading && (
                            <Loader2 className="size-4 animate-spin" />
                        )}

                        <Switch
                            checked={enabled}
                            disabled={disabled || isLoading}
                            onCheckedChange={handleChange}
                        />

                    </div>

                </div>

            </CardContent>

        </Card>
    );
}