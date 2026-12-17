import {
    ArrowLeft,
    Construction,
    Database,
} from "lucide-react";

import type {
    LucideIcon,
} from "lucide-react";

import {
    useNavigate,
} from "react-router-dom";

import {
    Button,
} from "@/components/ui/button";

import {
    Card,
    CardContent,
} from "@/components/ui/card";

import {
    Badge,
} from "@/components/ui/badge";


interface AtlasPagePlaceholderProps {

    title: string;

    description: string;

    icon?: LucideIcon;

    resourceId?: string;

    backPath?: string;

}


export default function AtlasPagePlaceholder({

    title,

    description,

    icon: Icon = Database,

    resourceId,

    backPath,

}: AtlasPagePlaceholderProps) {

    const navigate = useNavigate();

    return (

        <div className="space-y-6">

            {/* Page Header */}

            <div className="flex items-center gap-3">

                {backPath && (

                    <Button
                        variant="outline"
                        size="icon"
                        aria-label="Go back"
                        onClick={() => navigate(backPath)}
                    >
                        <ArrowLeft className="size-4" />
                    </Button>

                )}

                <div className="flex size-11 items-center justify-center rounded-lg border bg-muted">

                    <Icon className="size-5" />

                </div>

                <div className="space-y-1">

                    <h1 className="text-2xl font-semibold tracking-tight">

                        {title}

                    </h1>

                    <p className="text-sm text-muted-foreground">

                        {description}

                    </p>

                </div>

            </div>


            {/* Placeholder Content */}

            <Card>

                <CardContent className="flex min-h-80 flex-col items-center justify-center gap-4 p-8 text-center">

                    <div className="flex size-16 items-center justify-center rounded-full bg-muted">

                        <Construction className="size-8 text-muted-foreground" />

                    </div>

                    <Badge variant="secondary">

                        Under Development

                    </Badge>

                    <div className="space-y-2">

                        <h2 className="text-lg font-semibold">

                            {title}

                        </h2>

                        <p className="max-w-md text-sm text-muted-foreground">

                            This MongoDB Atlas workspace will be
                            available in the upcoming implementation
                            steps.

                        </p>

                    </div>

                    {resourceId && (

                        <div className="max-w-full rounded-md border bg-muted px-4 py-2">

                            <p className="text-xs text-muted-foreground">

                                Resource ID

                            </p>

                            <p className="break-all font-mono text-sm">

                                {resourceId}

                            </p>

                        </div>

                    )}

                </CardContent>

            </Card>

        </div>

    );

}