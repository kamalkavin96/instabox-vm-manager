import { useState } from "react";

import {
    Eye,
    EyeOff,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import AppCopyButton from "./AppCopyButton";

import { cn } from "@/lib/utils";


interface AppSecretFieldProps {
    value?: string | null;
    label?: string;
    copyable?: boolean;
    className?: string;
}


export function AppSecretField({
    value,
    label = "Secret",
    copyable = false,
    className,
}: AppSecretFieldProps) {

    const [visible, setVisible] = useState(false);

    const [previousValue, setPreviousValue] =
        useState(value);


    // Reset visibility immediately when the value changes.

    if (previousValue !== value) {

        setPreviousValue(value);

        setVisible(false);

    }


    if (!value) {

        return (
            <span className="text-sm text-muted-foreground">
                Not available
            </span>
        );

    }


    const isVisible =
        visible && previousValue === value;


    function toggleVisibility() {

        setVisible((previous) => !previous);

    }


    return (
        <div
            className={cn(
                "flex min-w-0 items-center gap-2",
                "rounded-md border bg-muted/20 px-3 py-1.5",
                className,
            )}
        >

            {/* Secret value */}

            <span
                className="min-w-0 flex-1 break-all font-mono text-sm"
            >
                {isVisible
                    ? value
                    : "••••••••••••"}
            </span>


            {/* Show or hide secret */}

            <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={
                    isVisible
                        ? `Hide ${label}`
                        : `Show ${label}`
                }
                aria-pressed={isVisible}
                onClick={toggleVisibility}
            >
                {isVisible ? (

                    <EyeOff
                        aria-hidden="true"
                        className="size-4"
                    />

                ) : (

                    <Eye
                        aria-hidden="true"
                        className="size-4"
                    />

                )}
            </Button>


            {/* Copy secret only when visible */}

            {copyable && isVisible && (

                <AppCopyButton
                    value={value}
                    label={label}
                />

            )}

        </div>
    );

}