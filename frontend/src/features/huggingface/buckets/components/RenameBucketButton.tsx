import { useState } from "react";

import { Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";

import RenameBucketDialog from "./RenameBucketDialog";

import type {
    HuggingFaceBucket,
} from "../types/bucket.types";

// --------------------------------------------------
// Types
// --------------------------------------------------

interface RenameBucketButtonProps {

    bucket: HuggingFaceBucket;

    disabled?: boolean;

    iconOnly?: boolean;

    onSuccess?: (bucket: HuggingFaceBucket) => void;

}

// --------------------------------------------------
// Component
// --------------------------------------------------

export default function RenameBucketButton({

    bucket,

    disabled = false,

    iconOnly = false,

    onSuccess,

}: RenameBucketButtonProps) {

    const [open, setOpen] = useState(false);

    return (

        <>

            <Button
                type="button"
                variant="outline"
                size={iconOnly ? "icon" : "sm"}
                disabled={disabled}
                title="Rename bucket"
                aria-label="Rename bucket"
                onClick={event => {

                    event.stopPropagation();

                    setOpen(true);

                }}
            >

                <Pencil className="size-4" />

                {!iconOnly && "Rename"}

            </Button>

            {open && (

                <RenameBucketDialog
                    open={open}
                    onOpenChange={setOpen}
                    bucket={bucket}
                    onSuccess={onSuccess}
                />

            )}

        </>

    );

}