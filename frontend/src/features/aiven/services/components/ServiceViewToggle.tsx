import {
    LayoutGrid,
    List,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    useAppDispatch,
    useAppSelector,
} from "@/store/hooks";

import {
    selectAivenServiceDisplayMode,
} from "../../store/aiven.selectors";

import {
    setServiceDisplayMode,
} from "../../store/aivenSlice";


export function ServiceViewToggle() {

    const dispatch = useAppDispatch();

    const displayMode = useAppSelector(
        selectAivenServiceDisplayMode,
    );


    return (
        <div
            role="group"
            aria-label="Service display mode"
            className="inline-flex items-center rounded-md border bg-background p-0.5"
        >

            <Button
                type="button"
                size="icon"
                variant={
                    displayMode === "table"
                        ? "secondary"
                        : "ghost"
                }
                className="size-8"
                aria-label="Table view"
                aria-pressed={displayMode === "table"}
                title="Table view"
                onClick={() =>
                    dispatch(setServiceDisplayMode("table"))
                }
            >
                <List className="size-4" />
            </Button>

            <Button
                type="button"
                size="icon"
                variant={
                    displayMode === "grid"
                        ? "secondary"
                        : "ghost"
                }
                className="size-8"
                aria-label="Grid view"
                aria-pressed={displayMode === "grid"}
                title="Grid view"
                onClick={() =>
                    dispatch(setServiceDisplayMode("grid"))
                }
            >
                <LayoutGrid className="size-4" />
            </Button>

        </div>
    );
}