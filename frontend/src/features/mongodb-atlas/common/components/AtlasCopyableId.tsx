import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    Check,
    Copy,
} from "lucide-react";

import {
    toast,
} from "sonner";

import {
    Button,
} from "@/components/ui/button";

import {
    cn,
} from "@/lib/utils";


interface AtlasCopyableIdProps {

    value?: string | null;

    label?: string;

    maxLength?: number;

    className?: string;

}


export default function AtlasCopyableId({

    value,

    label = "ID",

    maxLength = 16,

    className,

}: AtlasCopyableIdProps) {

    const [copied, setCopied] = useState(false);

    const timeoutRef =
        useRef<ReturnType<typeof setTimeout> | null>(null);


    useEffect(() => {

        return () => {

            if (timeoutRef.current) {

                clearTimeout(timeoutRef.current);
            }
        };

    }, []);


    const handleCopy = async () => {

        if (!value) {
            return;
        }

        try {

            await navigator.clipboard.writeText(value);

            setCopied(true);

            toast.success(`${label} copied`);

            if (timeoutRef.current) {

                clearTimeout(timeoutRef.current);
            }

            timeoutRef.current = setTimeout(() => {

                setCopied(false);

            }, 1500);

        } catch {

            toast.error(`Unable to copy ${label}`);
        }
    };


    if (!value) {

        return (

            <span className="text-muted-foreground">

                —

            </span>

        );
    }


    const displayValue = value.length > maxLength

        ? `${value.slice(0, maxLength)}…`

        : value;


    return (

        <div

            className={cn(

                "inline-flex max-w-full items-center gap-1",

                className,

            )}

        >

            <span

                title={value}

                className="truncate font-mono text-xs text-muted-foreground"

            >

                {displayValue}

            </span>

            <Button

                type="button"

                variant="ghost"

                size="icon"

                className="size-7 shrink-0"

                aria-label={`Copy ${label}`}

                onClick={(event) => {

                    event.stopPropagation();

                    void handleCopy();

                }}

            >

                {copied ? (

                    <Check className="size-3.5 text-emerald-500" />

                ) : (

                    <Copy className="size-3.5" />

                )}

            </Button>

        </div>

    );

}