import { useEffect } from "react";

import {
    ChevronRight,
    LayoutDashboard,
} from "lucide-react";

import {
    NavLink,
    useLocation,
    matchPath,
} from "react-router-dom";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
    useAppDispatch,
    useAppSelector,
} from "@/store/hooks";

import {
    toggleProvider,
    setExpandedProvider,
    setMobileSidebarOpen,
} from "@/store/slices/layoutSlice";

import { navigationGroups } from "./sidebar.config";
import { cn } from "@/lib/utils";

interface Props {
    mobile?: boolean;
}

export default function AppSidebarContent({
    mobile = false,
}: Props) {

    const dispatch = useAppDispatch();
    const location = useLocation();

    const activePath = matchPath(
        "/aiven/organizations/:organizationId/projects/:projectId/*",
        location.pathname,
    )
        ? "/aiven/projects"
        : location.pathname;

    const {
        sidebarCollapsed,
        expandedProvider,
    } = useAppSelector((state) => state.layout);

    const collapsed = sidebarCollapsed && !mobile;

    useEffect(() => {
        const provider = navigationGroups.find(
            (group) =>
                location.pathname.startsWith(
                    `/${group.id}/`
                )
        );

        if (provider) {
            dispatch(setExpandedProvider(provider.id));
        }
    }, [location.pathname, dispatch]);

    const closeMobile = () => {
        dispatch(setMobileSidebarOpen(false));
    };

    return (
        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">

            {!collapsed && (
                <div className="px-2 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Workspace
                </div>
            )}

            <NavLink
                to="/"
                end
                title="Dashboard"
                onClick={closeMobile}
                className={({ isActive }) =>
                    cn(
                        "flex h-9 items-center gap-2 rounded-md px-2 text-sm",
                        collapsed && "justify-center",
                        isActive
                            ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                            : "hover:bg-muted"
                    )
                }
            >
                <LayoutDashboard size={17} />

                {!collapsed && <span>Dashboard</span>}
            </NavLink>

            <div className="my-3 border-t border-sidebar-border" />

            {!collapsed && (
                <div className="px-2 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Providers
                </div>
            )}

            {navigationGroups.map((group) => {

                const GroupIcon = group.icon;

                const isExpanded =
                    expandedProvider === group.id;

                const isActiveProvider =
                    location.pathname.startsWith(
                        `/${group.id}/`
                    );

                if (collapsed) {
                    return (
                        <DropdownMenu key={group.id}>

                            <DropdownMenuTrigger asChild>
                                <button
                                    title={group.title}
                                    aria-label={group.title}
                                    className={cn(
                                        "flex h-10 w-full items-center justify-center rounded-md hover:bg-muted",
                                        isActiveProvider &&
                                            "bg-sidebar-accent text-sidebar-accent-foreground"
                                    )}
                                >
                                    <GroupIcon size={19} />
                                </button>
                            </DropdownMenuTrigger>

                            <DropdownMenuContent
                                side="right"
                                align="start"
                                className="w-52"
                            >
                                {group.items.map((item) => {
                                    const Icon = item.icon;

                                    return (
                                        <DropdownMenuItem
                                            key={item.id}
                                            asChild
                                        >
                                            <NavLink
                                                to={item.path}
                                                onClick={closeMobile}
                                            >
                                                <Icon size={16} />
                                                {item.title}
                                            </NavLink>
                                        </DropdownMenuItem>
                                    );
                                })}
                            </DropdownMenuContent>

                        </DropdownMenu>
                    );
                }

                return (
                    <div key={group.id}>

                        <button
                            type="button"
                            aria-expanded={isExpanded}
                            onClick={() =>
                                dispatch(toggleProvider(group.id))
                            }
                            className={cn(
                                "flex h-9 w-full items-center gap-2 rounded-md px-2 text-sm font-semibold hover:bg-muted",
                                isActiveProvider &&
                                    "text-sidebar-accent-foreground"
                            )}
                        >
                            <GroupIcon size={17} />

                            <span className="flex-1 text-left">
                                {group.title}
                            </span>

                            <ChevronRight
                                size={15}
                                className={cn(
                                    "transition-transform duration-200",
                                    isExpanded && "rotate-90"
                                )}
                            />
                        </button>

                        {isExpanded && (
                            <div className="ml-4 space-y-0.5 border-l border-sidebar-border pl-2">

                                {group.items.map((item) => {
                                    const Icon = item.icon;

                                    return (
                                        <NavLink
                                            key={item.id}
                                            to={item.path}
                                            onClick={closeMobile}
                                            className={() =>
                                                cn(
                                                    "flex h-8 items-center gap-2 rounded-md px-2 text-[13px]",
                                                    matchPath({ path: item.path, end: false }, activePath)
                                                        ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                                                        : "hover:bg-muted"
                                                )
                                            }
                                        >
                                            <Icon size={15} />

                                            <span>
                                                {item.title}
                                            </span>
                                        </NavLink>
                                    );
                                })}

                            </div>
                        )}

                    </div>
                );
            })}

        </nav>
    );
}