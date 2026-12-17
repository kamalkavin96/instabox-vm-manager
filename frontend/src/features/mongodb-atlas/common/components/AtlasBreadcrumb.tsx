import {
    ChevronRight,
    Database,
} from "lucide-react";

import {
    Link,
} from "react-router-dom";

import {
    ATLAS_ROUTES,
} from "../constants/atlas.routes";


export interface AtlasBreadcrumbItem {

    label: string;

    path?: string;

}


interface AtlasBreadcrumbProps {

    items: AtlasBreadcrumbItem[];

}


export default function AtlasBreadcrumb({

    items,

}: AtlasBreadcrumbProps) {

    return (

        <nav

            aria-label="Breadcrumb"

            className="min-w-0"

        >

            <ol className="flex flex-wrap items-center gap-2 text-sm">

                <li>

                    <Link

                        to={ATLAS_ROUTES.ACCOUNTS}

                        className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"

                    >

                        <Database className="size-4" />

                        MongoDB Atlas

                    </Link>

                </li>

                {items.map((item, index) => {

                    const isLast =
                        index === items.length - 1;

                    return (

                        <li

                            key={`${item.label}-${index}`}

                            className="inline-flex min-w-0 items-center gap-2"

                        >

                            <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />

                            {item.path && !isLast ? (

                                <Link

                                    to={item.path}

                                    className="truncate text-muted-foreground transition-colors hover:text-foreground"

                                >

                                    {item.label}

                                </Link>

                            ) : (

                                <span

                                    aria-current={isLast ? "page" : undefined}

                                    className={
                                        isLast
                                            ? "truncate font-medium text-foreground"
                                            : "truncate text-muted-foreground"
                                    }

                                >

                                    {item.label}

                                </span>

                            )}

                        </li>

                    );

                })}

            </ol>

        </nav>

    );

}