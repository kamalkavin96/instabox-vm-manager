import {
    Construction,
    type LucideIcon,
} from "lucide-react";

import {
    Card,
    CardContent,
} from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";

interface AtlasPendingFeatureProps {
    title: string;
    description: string;
    features?: string[];
    icon?: LucideIcon;
    phase?: string;
}

export default function AtlasPendingFeature({
    title,
    description,
    features = [],
    icon: Icon = Construction,
    phase = "Phase C",
}: AtlasPendingFeatureProps) {

    return (
        <Card className="border-dashed">

            <CardContent className="flex flex-col items-center px-6 py-12 text-center">

                <div className="mb-4 flex size-14 items-center justify-center rounded-xl bg-muted">

                    <Icon className="size-7 text-muted-foreground" />

                </div>

                <Badge variant="secondary" className="mb-3">
                    Planned · {phase}
                </Badge>

                <h3 className="text-lg font-semibold">
                    {title}
                </h3>

                <p className="mt-2 max-w-lg text-sm text-muted-foreground">
                    {description}
                </p>

                {features.length > 0 && (

                    <div className="mt-6 flex max-w-2xl flex-wrap justify-center gap-2">

                        {features.map(feature => (

                            <Badge
                                key={feature}
                                variant="outline"
                            >
                                {feature}
                            </Badge>

                        ))}

                    </div>

                )}

                <p className="mt-6 text-xs text-muted-foreground">
                    Additional backend API integration is required.
                </p>

            </CardContent>

        </Card>
    );
}
