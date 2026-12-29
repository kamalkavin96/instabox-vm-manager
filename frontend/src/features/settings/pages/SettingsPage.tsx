import { ChevronRight, Settings, ArrowLeft } from 'lucide-react';
import { Link, Route, Routes } from 'react-router-dom';
import AppPageHeader from '@/components/common/AppPageHeader';
import { Button } from '@/components/ui/button';
import { settingsSections } from '../settings.registry';

function SettingsHome() {
  return (
    <div className="w-full min-w-0">
      <AppPageHeader
        title="Settings"
        subtitle="Manage your application, account, security and preferences."
        icon={<span className="inline-flex size-9 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"><Settings size={20} aria-hidden="true" /></span>}
      />
      <nav aria-label="Application settings" className="bg-card divide-y overflow-hidden rounded-xl border">
        {settingsSections.map(({ id, title, description, icon: Icon, color }) => (
          <Link
            key={id}
            to={`/settings/${id}`}
            className="hover:bg-muted/50 focus-visible:ring-ring flex w-full items-center gap-4 px-4 py-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset sm:px-5"
          >
            <span className={`inline-flex size-11 shrink-0 items-center justify-center rounded-xl ${color}`}>
              <Icon size={22} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{title}</span>
              <span className="text-muted-foreground mt-1 block text-xs sm:text-sm">{description}</span>
            </span>
            <ChevronRight size={18} className="text-muted-foreground shrink-0" aria-hidden="true" />
          </Link>
        ))}
      </nav>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Routes>
      <Route index element={<SettingsHome />} />
      {settingsSections.map((section) => {
        const Page = section.page;
        return <Route key={section.id} path={section.id} element={<Page section={section} />} />;
      })}
      <Route path="*" element={
        <div className="w-full">
          <AppPageHeader title="Setting not found" actions={<Button asChild variant="outline"><Link to="/settings"><ArrowLeft /> Back</Link></Button>} />
        <p className="text-muted-foreground text-sm">Choose a setting from the settings list.</p>
      </div>
      } />
    </Routes>
  );
}
