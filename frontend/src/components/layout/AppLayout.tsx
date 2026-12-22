import { Outlet } from 'react-router-dom';

import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';

import AppSidebar from './sidebar/AppSidebar';

import { useAppDispatch, useAppSelector } from '@/store/hooks';

import { setMobileSidebarOpen } from '@/store/slices/layoutSlice';

import FileTransferHost from '@/features/instabox/filemanager/components/transfers/FileTransferHost';

export default function AppLayout() {
  // ========================================================
  // REDUX STATE
  // ========================================================

  const dispatch = useAppDispatch();

  const mobileSidebarOpen = useAppSelector(
    (state) => state.layout.mobileSidebarOpen
  );

  // ========================================================
  // APPLICATION LAYOUT
  // ========================================================

  return (
    <FileTransferHost>
      <div
        className="bg-background text-foreground flex h-dvh w-full
          overflow-hidden"
      >
        {/* =========================================
                    DESKTOP SIDEBAR
                ========================================= */}

        <aside
          className="border-border hidden h-full shrink-0 overflow-hidden
            border-r md:flex"
        >
          <AppSidebar />
        </aside>

        {/* =========================================
                    MOBILE SIDEBAR
                ========================================= */}

        <Sheet
          open={mobileSidebarOpen}
          onOpenChange={(open) => dispatch(setMobileSidebarOpen(open))}
        >
          <SheetContent
            side="left"
            className="w-[248px] gap-0 overflow-hidden p-0"
            showCloseButton={false}
          >
            <SheetTitle className="sr-only">Application Navigation</SheetTitle>

            <SheetDescription className="sr-only">
              Navigate between application features.
            </SheetDescription>

            <AppSidebar />
          </SheetContent>
        </Sheet>

        {/* =========================================
                    MAIN APPLICATION WORKSPACE
                ========================================= */}

        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {/* Route content */}

          <div
            className="min-h-0 min-w-0 flex-1 overflow-y-auto p-3 sm:p-4 lg:p-6
              has-[>[data-slot=monitoring-frame]]:p-0"
          >
            <Outlet />
          </div>
        </main>
      </div>
    </FileTransferHost>
  );
}
