import { useEffect } from 'react';

import { ChevronRight, LayoutDashboard } from 'lucide-react';

import { NavLink, useLocation, matchPath } from 'react-router-dom';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { useAppDispatch, useAppSelector } from '@/store/hooks';

import {
  toggleProvider,
  setExpandedProvider,
  setMobileSidebarOpen,
} from '@/store/slices/layoutSlice';

import { navigationGroups } from './sidebar.config';
import ProviderBrandIcon from './ProviderBrandIcon';
import { cn } from '@/lib/utils';

interface Props {
  mobile?: boolean;
}

export default function AppSidebarContent({ mobile = false }: Props) {
  const dispatch = useAppDispatch();
  const location = useLocation();

  const activePath = matchPath(
    '/aiven/organizations/:organizationId/projects/:projectId/*',
    location.pathname
  )
    ? '/aiven/projects'
    : location.pathname;

  const { sidebarCollapsed, expandedProvider } = useAppSelector(
    (state) => state.layout
  );

  const collapsed = sidebarCollapsed && !mobile;

  const activeProvider = navigationGroups.find((group) =>
    group.basePath
      ? matchPath({ path: group.basePath, end: false }, location.pathname)
      : location.pathname.startsWith(`/${group.id}/`)
  );

  useEffect(() => {
    if (activeProvider) {
      dispatch(setExpandedProvider(activeProvider.id));
    }
  }, [activeProvider, location.pathname, dispatch]);

  const closeMobile = () => {
    dispatch(setMobileSidebarOpen(false));
  };

  return (
    <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
      {!collapsed && (
        <div
          className="text-muted-foreground px-2 py-2 text-[11px] font-semibold
            tracking-wider uppercase"
        >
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
            'flex h-9 items-center gap-2 rounded-md px-2 text-sm',
            collapsed && 'justify-center',
            isActive
              ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
              : 'hover:bg-muted'
          )
        }
      >
        <LayoutDashboard size={17} />

        {!collapsed && <span>Dashboard</span>}
      </NavLink>

      <div className="border-sidebar-border my-3 border-t" />

      {!collapsed && (
        <div
          className="text-muted-foreground px-2 py-2 text-[11px] font-semibold
            tracking-wider uppercase"
        >
          Providers
        </div>
      )}

      {navigationGroups.map((group) => {
        const isExpanded = expandedProvider === group.id;

        const isActiveProvider = activeProvider?.id === group.id;

        if (collapsed) {
          return (
            <DropdownMenu key={group.id}>
              <DropdownMenuTrigger asChild>
                <button
                  title={group.title}
                  aria-label={group.title}
                  className={cn(
                    `hover:bg-muted flex h-10 w-full items-center justify-center
                    rounded-md`,
                    isActiveProvider &&
                      'bg-sidebar-accent text-sidebar-accent-foreground'
                  )}
                >
                  <ProviderBrandIcon group={group} collapsed />
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent side="right" align="start" className="w-52">
                {group.items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <DropdownMenuItem key={item.id} asChild>
                      <NavLink to={item.path} end={item.end} onClick={closeMobile}>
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
              onClick={() => dispatch(toggleProvider(group.id))}
              className={cn(
                `hover:bg-muted flex h-9 w-full items-center gap-2 rounded-md
                px-2 text-sm font-semibold`,
                isActiveProvider && 'text-sidebar-accent-foreground'
              )}
            >
              <ProviderBrandIcon group={group} />

              <span className="flex-1 text-left">{group.title}</span>

              <ChevronRight
                size={15}
                className={cn(
                  'transition-transform duration-200',
                  isExpanded && 'rotate-90'
                )}
              />
            </button>

            {isExpanded && (
              <div
                className="border-sidebar-border ml-4 space-y-0.5 border-l pl-2"
              >
                {group.items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <NavLink
                      key={item.id}
                      to={item.path}
                      end={item.end}
                      onClick={closeMobile}
                      className={() =>
                        cn(
                          `flex h-8 items-center gap-2 rounded-md px-2
                          text-[13px]`,
                          matchPath(
                            { path: item.path, end: item.end ?? false },
                            activePath
                          )
                            ? `bg-sidebar-accent text-sidebar-accent-foreground
                              font-medium`
                            : 'hover:bg-muted'
                        )
                      }
                    >
                      <Icon size={15} />

                      <span>{item.title}</span>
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
