import { useState } from 'react';
import { ChevronsUpDown, LogOut, Mail, Settings } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { toast } from 'sonner';

import { useAuth } from '@/features/auth/context/AuthContext';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setMobileSidebarOpen } from '@/store/slices/layoutSlice';
import { cn } from '@/lib/utils';

interface Props {
  mobile?: boolean;
}

export default function AppSidebarFooter({ mobile = false }: Props) {
  const dispatch = useAppDispatch();
  const collapsed =
    useAppSelector((state) => state.layout.sidebarCollapsed) && !mobile;

  const { state, logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const user = state.status === 'authenticated' ? state.user : null;
  const initials = (user?.name?.trim() || 'Admin')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase();

  function closeMobileSidebar() {
    dispatch(setMobileSidebarOpen(false));
  }

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await logout();
    } catch {
      toast.error('Unable to sign out. Please try again.');
      setSigningOut(false);
    }
  }

  return (
    <div className="border-sidebar-border shrink-0 border-t p-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="User menu"
            title="User menu"
            className={cn(
              'hover:bg-muted flex w-full items-center gap-2 rounded-md p-2',
              collapsed && 'justify-center p-0'
            )}
          >
            <Avatar className="size-8 shrink-0">
              <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                {initials}
              </AvatarFallback>
            </Avatar>

            {!collapsed && (
              <>
                <div className="min-w-0 flex-1 text-left">
                  <div className="truncate text-sm font-medium">
                    {user?.name || 'Account'}
                  </div>
                  <div className="text-muted-foreground text-xs">
                    Administrator
                  </div>
                </div>
                <ChevronsUpDown size={14} className="shrink-0" />
              </>
            )}
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          side={mobile ? 'top' : 'right'}
          align="end"
          className="w-64 max-w-[calc(100vw-2rem)]"
        >
          <DropdownMenuItem asChild>
            <NavLink
              to="/settings/account-info"
              onClick={closeMobileSidebar}
              title={user?.email || 'Account info'}
              aria-label={user?.email ? `Account info: ${user.email}` : 'Account info'}
              className="min-w-0 cursor-pointer"
            >
              <Mail size={16} className="text-blue-600 dark:text-blue-400" />
              <span className="min-w-0 flex-1 break-all">
                {user?.email || 'Account info'}
              </span>
            </NavLink>
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem asChild>
            <NavLink to="/settings" onClick={closeMobileSidebar} className="cursor-pointer">
              <Settings size={16} className="text-indigo-600 dark:text-indigo-400" />
              Settings
            </NavLink>
          </DropdownMenuItem>

          <DropdownMenuItem
            variant="destructive"
            disabled={signingOut}
            onClick={() => void signOut()}
            className="cursor-pointer"
          >
            <LogOut size={16} />
            {signingOut ? 'Signing out…' : 'Sign out'}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
