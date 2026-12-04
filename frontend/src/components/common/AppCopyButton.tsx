import { useEffect, useRef, useState } from "react";
import { Copy, Check } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";

import { cn } from "@/lib/utils";

interface AppCopyButtonProps {
    value: string;
    label?: string;
    className?: string;
}

export default function AppCopyButton({
    value,
    label = "Copy",
    className,
}: Readonly<AppCopyButtonProps>) {

    const [copied, setCopied] = useState(false);

    const timer = useRef<
        ReturnType<typeof setTimeout> | null
    >(null);

    useEffect(() => {
        return () => {
            if (timer.current) {
                clearTimeout(timer.current);
            }
        };
    }, []);

    const handleCopy = async (
        event: React.MouseEvent<HTMLButtonElement>
    ) => {

        event.stopPropagation();

        if (!value) return;

        try {

            await navigator.clipboard.writeText(value);

            setCopied(true);

            toast.success(`${label} copied`);

            if (timer.current) {
                clearTimeout(timer.current);
            }

            timer.current = setTimeout(() => {
                setCopied(false);
            }, 1500);

        } catch {

            toast.error(`Unable to copy ${label}`);

        }
    };

    return (
        <Tooltip>

            <TooltipTrigger asChild>

                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={!value}
                    aria-label={`Copy ${label}`}
                    onClick={handleCopy}
                    className={cn(
                        "size-6 shrink-0",
                        className
                    )}
                >
                    {copied ? (
                        <Check className="size-3.5 text-success" />
                    ) : (
                        <Copy className="size-3.5 text-muted-foreground" />
                    )}
                </Button>

            </TooltipTrigger>

            <TooltipContent>
                {copied ? "Copied!" : `Copy ${label}`}
            </TooltipContent>

        </Tooltip>
    );
}