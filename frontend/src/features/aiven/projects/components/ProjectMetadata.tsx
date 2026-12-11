import {
    Tags,
    Mail,
    type LucideIcon,
} from "lucide-react";

import {
    hasProjectMetadata,
} from "../utils/project.utils";


function formatValue(value: unknown): string {

    if (value === null || value === undefined) {
        return "—";
    }

    if (typeof value === "object") {
        return JSON.stringify(value, null, 2);
    }

    return String(value);
}


function MetadataValue({
    value,
}: {
    value: unknown;
}) {

    if (typeof value === "object" && value !== null) {

        return (
            <pre className="
                max-w-full overflow-auto whitespace-pre-wrap
                break-all rounded-md bg-muted p-3
                font-mono text-xs
            ">
                {formatValue(value)}
            </pre>
        );
    }

    return (
        <span className="break-all text-sm">
            {formatValue(value)}
        </span>
    );
}


interface MetadataPanelProps {
    title: string;
    icon: LucideIcon;
    value: unknown;
    emptyMessage: string;
}


function MetadataPanel({
    title,
    icon: Icon,
    value,
    emptyMessage,
}: MetadataPanelProps) {

    return (
        <section className="rounded-lg border bg-card">

            <div className="flex items-center gap-2 border-b px-4 py-3">

                <Icon className="size-4 text-muted-foreground" />

                <h3 className="text-sm font-semibold">
                    {title}
                </h3>

            </div>


            {!hasProjectMetadata(value) ? (

                <div className="
                    flex min-h-48 flex-col
                    items-center justify-center gap-3 p-6
                ">

                    <div className="
                        flex size-10 items-center justify-center
                        rounded-md bg-muted
                    ">
                        <Icon className="size-5 text-muted-foreground" />
                    </div>

                    <p className="text-sm text-muted-foreground">
                        {emptyMessage}
                    </p>

                </div>

            ) : Array.isArray(value) ? (

                <div className="divide-y">

                    {value.map((item, index) => (

                        <div
                            key={index}
                            className="px-4 py-3"
                        >
                            <MetadataValue value={item} />
                        </div>

                    ))}

                </div>

            ) : typeof value === "object" && value !== null ? (

                <dl className="divide-y">

                    {Object.entries(value).map(([key, item]) => (

                        <div
                            key={key}
                            className="
                                grid grid-cols-1 gap-2 px-4 py-3
                                sm:grid-cols-[180px_minmax(0,1fr)]
                            "
                        >

                            <dt className="break-all text-xs font-medium text-muted-foreground">
                                {key}
                            </dt>

                            <dd className="min-w-0">
                                <MetadataValue value={item} />
                            </dd>

                        </div>

                    ))}

                </dl>

            ) : (

                <div className="p-4">
                    <MetadataValue value={value} />
                </div>

            )}

        </section>
    );
}


export function ProjectTags({
    tags,
}: {
    tags: unknown;
}) {

    return (
        <MetadataPanel
            title="Project Tags"
            icon={Tags}
            value={tags}
            emptyMessage="No tags configured for this project."
        />
    );
}


export function ProjectTechnicalContacts({
    contacts,
}: {
    contacts: unknown;
}) {

    return (
        <MetadataPanel
            title="Technical Contacts"
            icon={Mail}
            value={contacts}
            emptyMessage="No technical contacts configured."
        />
    );
}