import { useAppSelector } from "@/store/hooks";
import { cn } from "@/lib/utils";

import AppSidebarHeader from "./AppSidebarHeader";
import AppSidebarContent from "./AppSidebarContent";
import AppSidebarFooter from "./AppSidebarFooter";

interface Props {
    mobile?: boolean;
}

export default function AppSidebar({
    mobile = false,
}: Props) {

    const collapsed = useAppSelector(
        (state) => state.layout.sidebarCollapsed
    );

    return (
        <aside
            className={cn(
                "flex h-full shrink-0 flex-col overflow-hidden",
                "border-r border-sidebar-border",
                "bg-sidebar text-sidebar-foreground",
                "transition-[width] duration-200",
                mobile
                    ? "w-full"
                    : collapsed
                        ? "w-14"
                        : "w-[248px]"
            )}
        >
            <AppSidebarHeader mobile={mobile} />

            <AppSidebarContent mobile={mobile} />

            <AppSidebarFooter mobile={mobile} />
        </aside>
    );
}