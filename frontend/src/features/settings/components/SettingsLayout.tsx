import type { ReactNode } from 'react';
import { ArrowLeft, Link2, MoreHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import AppPageHeader from '@/components/common/AppPageHeader';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { SettingsSection } from '../settings.types';

export default function SettingsLayout({ section, actions, children }: {
  section: SettingsSection;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const Icon = section.icon;

  async function copyPageLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin + window.location.pathname);
      toast.success('Page link copied');
    } catch {
      toast.error('Unable to copy the page link.');
    }
  }

  return (
    <div className="w-full min-w-0">
      <AppPageHeader
        title={section.title}
        subtitle={section.description}
        icon={<span className={`inline-flex size-9 items-center justify-center rounded-lg ${section.color}`}><Icon size={20} aria-hidden="true" /></span>}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline">
              <Link to="/settings"><ArrowLeft /> Back</Link>
            </Button>
            {actions}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" aria-label="More settings actions" title="More actions">
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => void copyPageLink()}><Link2 /> Copy page link</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        }
      />
      <div className="w-full min-w-0 space-y-4">{children}</div>
    </div>
  );
}
