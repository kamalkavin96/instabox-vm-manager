import { Badge } from "@/components/ui/badge";

interface Props {
    authorized: boolean | null;
    expiresAt?: string | null;
    keyExpiryDisabled?: boolean | null;
}

export default function TailscaleDeviceStatusBadge({
    authorized,
    expiresAt,
    keyExpiryDisabled,
}: Props) {

    const expired =
        keyExpiryDisabled === false &&
        Boolean(expiresAt) &&
        new Date(expiresAt!).getTime() < Date.now();

    if (authorized === false) {

        return (
            <Badge variant="destructive">
                Unauthorized
            </Badge>
        );
    }

    if (expired) {

        return (
            <Badge variant="destructive">
                Key Expired
            </Badge>
        );
    }

    if (authorized === true) {

        return (
            <Badge className="border-green-500/30 bg-green-500/10 text-green-600">
                Authorized
            </Badge>
        );
    }

    return (
        <Badge variant="outline">
            Unknown
        </Badge>
    );
}