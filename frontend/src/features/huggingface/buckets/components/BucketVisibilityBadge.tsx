import { Globe, Lock, HelpCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";

interface Props {
    privateBucket: boolean | null;
}

const BucketVisibilityBadge = ({
    privateBucket,
}: Props) => {

    if (privateBucket === null) {

        return (
            <Badge variant="outline" className="gap-1">
                <HelpCircle className="size-3" />
                Unknown
            </Badge>
        );
    }

    if (privateBucket) {

        return (
            <Badge
                variant="outline"
                className="gap-1 border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
            >
                <Lock className="size-3" />
                Private
            </Badge>
        );
    }

    return (
        <Badge
            variant="outline"
            className="gap-1 border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        >
            <Globe className="size-3" />
            Public
        </Badge>
    );
};

export default BucketVisibilityBadge;