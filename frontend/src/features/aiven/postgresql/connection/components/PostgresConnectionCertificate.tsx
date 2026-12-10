import {
    ShieldCheck,
    Download,
    Loader2,
    FileKey,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    AppSectionCard,
} from "@/components/common/AppSectionCard";

interface Props {
    disabled?: boolean;
    downloading?: boolean;
    onDownload: () => void;
}

export function PostgresConnectionCertificate({
    disabled = false,
    downloading = false,
    onDownload,
}: Props) {

    return (
        <AppSectionCard
            title="CA Certificate"
            description="Download the Aiven project certificate authority."
            icon={ShieldCheck}
        >

            <div className="space-y-4">

                <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-muted/20 p-4">

                    <div className="flex items-center gap-3">

                        <div className="flex size-11 items-center justify-center rounded-lg bg-muted text-primary">

                            <FileKey className="size-5" />

                        </div>

                        <div>

                            <p className="text-sm font-semibold">
                                ca.pem
                            </p>

                            <p className="text-xs text-muted-foreground">
                                PEM certificate
                            </p>

                        </div>

                    </div>

                    <Button
                        variant="outline"
                        disabled={disabled || downloading}
                        onClick={onDownload}
                    >

                        {downloading ? (

                            <Loader2 className="size-4 animate-spin" />

                        ) : (

                            <Download className="size-4" />

                        )}

                        Download Certificate

                    </Button>

                </div>

                <div className="space-y-2">

                    <h4 className="text-sm font-medium">
                        Configuration Instructions
                    </h4>

                    <ol className="list-decimal space-y-2 pl-5 text-xs text-muted-foreground">

                        <li>
                            Download the CA certificate.
                        </li>

                        <li>
                            Save the certificate on your
                            application server or local machine.
                        </li>

                        <li>
                            Configure the certificate path in
                            your PostgreSQL client.
                        </li>

                        <li>
                            Use verify-full SSL mode where
                            supported by the client.
                        </li>

                    </ol>

                </div>

            </div>

        </AppSectionCard>
    );
}