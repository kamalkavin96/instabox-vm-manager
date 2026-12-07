import { Badge } from "@/components/ui/badge";

import type { AuthKeyStatus }
    from "../types/authKey.types";

export default function AuthKeyStatusBadge({
    status,
}: {
    status: AuthKeyStatus;
}) {

    switch (status) {

        case "AVAILABLE":

            return (
                <Badge className="border-green-500/30 bg-green-500/10 text-green-600">
                    Available
                </Badge>
            );

        case "EXPIRED":

            return (
                <Badge className="border-amber-500/30 bg-amber-500/10 text-amber-600">
                    Expired
                </Badge>
            );

        case "REVOKED":

            return (
                <Badge variant="destructive">
                    Revoked
                </Badge>
            );

        case "NOT_LISTED":

            return (
                <Badge variant="outline">
                    Not Listed
                </Badge>
            );

        default:

            return (
                <Badge variant="outline">
                    Unknown
                </Badge>
            );
    }
}