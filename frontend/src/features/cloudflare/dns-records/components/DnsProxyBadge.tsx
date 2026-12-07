import {
    Cloud,
    CloudOff,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";

interface DnsProxyBadgeProps {

    proxied?: boolean | null;

    proxiable?: boolean | null;
}

export function DnsProxyBadge({
    proxied,
    proxiable,
}: DnsProxyBadgeProps) {

    if (proxied == null) {

        return (
            <Badge variant="secondary">
                Unknown
            </Badge>
        );
    }

    if (proxied) {

        return (

            <Badge
                variant="outline"
                className="gap-1.5 border-orange-500/20 bg-orange-500/10 text-orange-500"
            >

                <Cloud className="size-4 fill-orange-500/20" />

                Proxied

            </Badge>

        );
    }

    return (

        <Badge
            variant="outline"
            className="gap-1.5 text-muted-foreground"
        >

            <CloudOff className="size-4" />

            {proxiable === false
                ? "DNS Only"
                : "DNS Only"
            }

        </Badge>

    );
}