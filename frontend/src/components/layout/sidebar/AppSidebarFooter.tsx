import {
    Settings,
    Sun,
    Moon,
    Monitor,
    ChevronsUpDown,
    User,
} from "lucide-react";

import { NavLink } from "react-router-dom";

import {
    Avatar,
    AvatarFallback,
} from "@/components/ui/avatar";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setMobileSidebarOpen } from "@/store/slices/layoutSlice";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";

interface Props {
    mobile?: boolean;
}

export default function AppSidebarFooter({
    mobile = false,
}: Props) {

    const dispatch = useAppDispatch();

    const collapsed = useAppSelector(
        (state) => state.layout.sidebarCollapsed
    ) && !mobile;

    const { theme, setTheme } = useTheme();

    return (
        <div className="shrink-0 space-y-1 border-t border-sidebar-border p-2">

            <NavLink
                to="/settings"
                title="Application Settings"
                onClick={() =>
                    dispatch(setMobileSidebarOpen(false))
                }
                className={({ isActive }) =>
                    cn(
                        "flex h-9 items-center gap-2 rounded-md px-2 text-sm hover:bg-muted",
                        collapsed && "justify-center",
                        isActive &&
                            "bg-sidebar-accent text-sidebar-accent-foreground"
                    )
                }
            >
                <Settings size={17} />

                {!collapsed && <span>Settings</span>}
            </NavLink>

            <DropdownMenu>

                <DropdownMenuTrigger asChild>
                    <button
                        title="Appearance"
                        aria-label="Change appearance"
                        className={cn(
                            "flex h-9 w-full items-center gap-2 rounded-md px-2 text-sm hover:bg-muted",
                            collapsed && "justify-center"
                        )}
                    >
                        {theme === "dark"
                            ? <Moon size={17} />
                            : theme === "light"
                                ? <Sun size={17} />
                                : <Monitor size={17} />
                        }

                        {!collapsed && (
                            <span className="flex-1 text-left">
                                Appearance
                            </span>
                        )}
                    </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                    side="right"
                    align="end"
                >
                    <DropdownMenuItem
                        onClick={() => setTheme("light")}
                    >
                        <Sun size={16} />
                        Light
                    </DropdownMenuItem>

                    <DropdownMenuItem
                        onClick={() => setTheme("dark")}
                    >
                        <Moon size={16} />
                        Dark
                    </DropdownMenuItem>

                    <DropdownMenuItem
                        onClick={() => setTheme("system")}
                    >
                        <Monitor size={16} />
                        System
                    </DropdownMenuItem>
                </DropdownMenuContent>

            </DropdownMenu>

            <div className="my-2 border-t border-sidebar-border" />

            <DropdownMenu>

                <DropdownMenuTrigger asChild>
                    <button
                        aria-label="User menu"
                        className={cn(
                            "flex w-full items-center gap-2 rounded-md p-2 hover:bg-muted",
                            collapsed && "justify-center p-0"
                        )}
                    >
                        <Avatar className="size-8">
                            <AvatarFallback className="bg-primary text-xs text-primary-foreground">
                                AD
                            </AvatarFallback>
                        </Avatar>

                        {!collapsed && (
                            <>
                                <div className="min-w-0 flex-1 text-left">
                                    <div className="truncate text-sm font-medium">
                                        Admin
                                    </div>

                                    <div className="text-xs text-muted-foreground">
                                        Administrator
                                    </div>
                                </div>

                                <ChevronsUpDown size={14} />
                            </>
                        )}
                    </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                    side="right"
                    align="end"
                    className="w-44"
                >
                    <DropdownMenuItem disabled>
                        <User size={16} />
                        Demo Profile
                    </DropdownMenuItem>

                    <DropdownMenuItem asChild>
                        <NavLink
                            to="/settings"
                            onClick={() =>
                                dispatch(setMobileSidebarOpen(false))
                            }
                        >
                            <Settings size={16} />
                            Settings
                        </NavLink>
                    </DropdownMenuItem>
                </DropdownMenuContent>

            </DropdownMenu>

        </div>
    );
}