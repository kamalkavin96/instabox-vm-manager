import {

    Database,

    Globe2,

    ShieldCheck,

    ArrowRight,

    Files,

} from "lucide-react";

import { useNavigate } from "react-router-dom";

import {

    Card,

    CardContent,

    CardFooter,

} from "@/components/ui/card";

import { Button } from "@/components/ui/button";

import { Badge } from "@/components/ui/badge";

import type {

    OracleBucket,

} from "../types/objectStorage.types";

import { formatBytes } from "../utils/storage.utils";

import {

    formatDate,

} from "../../tenancies/utils/tenancy.utils";

interface Props {

    bucket: OracleBucket;

    tenancyName?: string;
}

export default function BucketCard({

    bucket,

    tenancyName,

}: Props) {

    const navigate = useNavigate();

    return (

        <Card className="flex h-full flex-col transition-shadow hover:shadow-md">

            <CardContent className="flex-1 space-y-4 p-5">

                <div className="flex items-start gap-3">

                    <div className="rounded-xl bg-primary/10 p-3">

                        <Database className="size-6 text-primary" />

                    </div>

                    <div className="min-w-0 flex-1">

                        <h3 className="truncate font-semibold">

                            {bucket.bucketName}

                        </h3>

                        <p className="truncate text-xs text-muted-foreground">

                            {tenancyName ?? bucket.namespaceName}

                        </p>

                    </div>

                    <Badge variant="outline">

                        {bucket.storageTier}

                    </Badge>

                </div>

                <div className="flex flex-wrap gap-2">

                    <Badge variant="secondary">

                        <ShieldCheck className="mr-1 size-3" />

                        {bucket.publicAccessType === "NoPublicAccess"

                            ? "Private"

                            : bucket.publicAccessType}

                    </Badge>

                    {bucket.versioning === "Enabled" && (

                        <Badge variant="outline">

                            Versioning

                        </Badge>

                    )}

                </div>

                <div className="grid grid-cols-2 gap-4">

                    <div>

                        <p className="text-xs text-muted-foreground">

                            Storage Used

                        </p>

                        <p className="text-xl font-semibold">

                            {formatBytes(bucket.approximateSize)}

                        </p>

                    </div>

                    <div>

                        <p className="flex items-center gap-1 text-xs text-muted-foreground">

                            <Files className="size-3" />

                            Objects

                        </p>

                        <p className="text-xl font-semibold">

                            {bucket.approximateCount ?? "—"}

                        </p>

                    </div>

                </div>

                <p className="flex items-center gap-2 text-sm">

                    <Globe2 className="size-4" />

                    {bucket.region}

                </p>

                <p className="text-xs text-muted-foreground">

                    Last synced: {formatDate(bucket.syncedAt)}

                </p>

            </CardContent>

            <CardFooter className="border-t p-4">

                <Button

                    variant="outline"

                    className="w-full"

                    onClick={() => navigate(

                        `/oracle/object-storage/${bucket.id}`,

                    )}

                >

                    Manage Bucket

                    <ArrowRight className="size-4" />

                </Button>

            </CardFooter>

        </Card>
    );
}