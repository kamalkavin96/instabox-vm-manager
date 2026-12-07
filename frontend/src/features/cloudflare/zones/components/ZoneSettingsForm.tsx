import {
    ShieldCheck,
    Network,
    Database,
} from "lucide-react";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
} from "@/components/ui/card";

import {
    ZoneSettingControl,
} from "./ZoneSettingControl";

import {
    ZONE_SETTINGS,
} from "../utils/zone.utils";

import type {
    ZoneIdentifier,
    ZoneSettingsCategory,
} from "../types/zone.types";

interface ZoneSettingsFormProps
    extends ZoneIdentifier {

    category: ZoneSettingsCategory;
}

const categoryDetails = {

    ssl: {

        title: "SSL/TLS Configuration",

        description:
            "Manage encryption and HTTPS settings.",

        icon: ShieldCheck,

    },

    network: {

        title: "Network Configuration",

        description:
            "Manage network protocols and connectivity.",

        icon: Network,

    },

    caching: {

        title: "Caching Configuration",

        description:
            "Manage caching behavior and development mode.",

        icon: Database,

    },

};

export function ZoneSettingsForm({
    accountId,
    zoneId,
    category,
}: ZoneSettingsFormProps) {

    const details = categoryDetails[category];

    const Icon = details.icon;

    return (
        <Card>

            <CardHeader>

                <CardTitle className="flex items-center gap-2">

                    <Icon className="size-5" />

                    {details.title}

                </CardTitle>

                <CardDescription>

                    {details.description}

                </CardDescription>

            </CardHeader>

            <CardContent className="space-y-4">

                {category === "ssl" && (

                    <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-sm text-muted-foreground">

                        Full (Strict) is generally preferred when
                        the origin has a valid certificate accepted
                        by Cloudflare. Verify origin compatibility
                        before changing encryption modes.

                    </div>

                )}

                {ZONE_SETTINGS[category].map((definition) => (

                    <ZoneSettingControl
                        key={
                            `${accountId}:${zoneId}:${definition.id}`
                        }
                        accountId={accountId}
                        zoneId={zoneId}
                        definition={definition}
                    />

                ))}

            </CardContent>

        </Card>
    );
}