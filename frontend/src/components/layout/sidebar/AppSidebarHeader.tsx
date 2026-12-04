import {
    Boxes,
    PanelLeftClose,
    PanelLeftOpen,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    useAppDispatch,
    useAppSelector,
} from "@/store/hooks";

import {
    toggleSidebar,
    setMobileSidebarOpen,
} from "@/store/slices/layoutSlice";

import { APP_CONFIG } from "@/config/appConfig";
import { cn } from "@/lib/utils";

interface Props {
    mobile?: boolean;
}

export default function AppSidebarHeader({
    mobile = false,
}: Props) {

    const dispatch = useAppDispatch();

    const collapsed = useAppSelector(
        (state) => state.layout.sidebarCollapsed
    ) && !mobile;

    return (
        <div
            className={cn(
                "flex shrink-0 border-b border-sidebar-border",
                collapsed
                    ? "flex-col items-center gap-2 px-2 py-3"
                    : "items-center gap-3 p-3"
            )}
        >
            <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Boxes size={21} />
            </div>

            {!collapsed && (
                <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">
                        {APP_CONFIG.name}
                    </div>

                    <div className="text-xs text-muted-foreground">
                        v{APP_CONFIG.version}
                    </div>
                </div>
            )}

            <Button
                variant="ghost"
                size="icon"
                className="size-7 shrink-0"
                aria-label={
                    collapsed
                        ? "Expand sidebar"
                        : "Collapse sidebar"
                }
                onClick={() =>
                    mobile
                        ? dispatch(setMobileSidebarOpen(false))
                        : dispatch(toggleSidebar())
                }
            >
                {collapsed
                    ? <PanelLeftOpen size={16} />
                    : <PanelLeftClose size={16} />
                }
            </Button>
        </div>
    );
}