import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const typeStyles: Record<string, string> = {

    A: "bg-blue-500/10 text-blue-600 border-blue-500/20",

    AAAA: "bg-indigo-500/10 text-indigo-600 border-indigo-500/20",

    CNAME: "bg-purple-500/10 text-purple-600 border-purple-500/20",

    MX: "bg-green-500/10 text-green-600 border-green-500/20",

    TXT: "bg-amber-500/10 text-amber-600 border-amber-500/20",

    NS: "bg-cyan-500/10 text-cyan-600 border-cyan-500/20",

    SRV: "bg-pink-500/10 text-pink-600 border-pink-500/20",

    CAA: "bg-teal-500/10 text-teal-600 border-teal-500/20",

    PTR: "bg-slate-500/10 text-slate-600 border-slate-500/20",

    HTTPS: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",

    TLSA: "bg-red-500/10 text-red-600 border-red-500/20",

};

export function DnsRecordTypeBadge({
    type,
}: {
    type: string;
}) {

    return (

        <Badge
            variant="outline"
            className={cn(
                "font-mono font-semibold",
                typeStyles[type]
                    ?? "bg-muted text-muted-foreground"
            )}
        >

            {type}

        </Badge>

    );
}