import { ShieldCheck, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface TenancyStatusBadgeProps {
    verified: boolean;
}

export default function TenancyStatusBadge({
    verified,
}: TenancyStatusBadgeProps) {

    return (
        <Badge
            variant="outline"
            className={
                verified
                    ? "gap-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "gap-1 border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400"
            }
        >
            {verified ? (
                <ShieldCheck className="size-3" />
            ) : (
                <ShieldAlert className="size-3" />
            )}

            {verified ? "Verified" : "Unverified"}
        </Badge>
    );
}