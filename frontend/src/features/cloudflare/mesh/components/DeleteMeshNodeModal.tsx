import { toast } from "sonner";

import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

import {

    Dialog,

    DialogContent,

    DialogHeader,

    DialogTitle,

    DialogDescription,

    DialogFooter,

} from "@/components/ui/dialog";

import {
    useDeleteCloudflareMeshNodeMutation,
} from "../api/cloudflareMeshApi";

import type {
    CloudflareMeshNode,
} from "../types/mesh.types";

import {
    getErrorMessage,
} from "../../accounts/utils/account.utils";

interface Props {

    node: CloudflareMeshNode;

    open: boolean;

    onOpenChange: (open: boolean) => void;
}

export function DeleteMeshNodeModal({

    node,

    open,

    onOpenChange,

}: Props) {

    const [deleteNode, { isLoading }] =
        useDeleteCloudflareMeshNodeMutation();

    const handleDelete = async () => {

        try {

            await deleteNode({

                accountId: node.accountId,

                nodeId: node.nodeId,

            }).unwrap();

            toast.success("Mesh node deleted");

            onOpenChange(false);

        } catch (error) {

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to delete Mesh node"
                )
            );
        }
    };

    return (

        <Dialog
            open={open}
            onOpenChange={value => {

                if (!isLoading) onOpenChange(value);

            }}
        >

            <DialogContent>

                <DialogHeader>

                    <DialogTitle>

                        Delete Mesh Node

                    </DialogTitle>

                    <DialogDescription>

                        Permanently delete {node.name} from Cloudflare?

                        This may disconnect private services.

                    </DialogDescription>

                </DialogHeader>

                <div className="rounded-lg border bg-muted/30 p-3">

                    <p className="font-medium">{node.name}</p>

                    <p className="break-all font-mono text-xs">

                        {node.nodeId}

                    </p>

                </div>

                <DialogFooter>

                    <Button
                        variant="outline"
                        disabled={isLoading}
                        onClick={() => onOpenChange(false)}
                    >

                        Cancel

                    </Button>

                    <Button
                        variant="destructive"
                        disabled={isLoading}
                        onClick={handleDelete}
                    >

                        {isLoading && (

                            <Loader2 className="size-4 animate-spin" />

                        )}

                        Delete Node

                    </Button>

                </DialogFooter>

            </DialogContent>

        </Dialog>

    );
}