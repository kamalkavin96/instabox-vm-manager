import { UserRound, Mail, ShieldCheck, Globe } from 'lucide-react';
import { useAuth } from '@/features/auth/context/AuthContext';
import SettingsLayout from '../components/SettingsLayout';
import SettingsInfoRow from '../components/SettingsInfoRow';
import type { SettingsPageProps } from '../settings.types';

export default function AccountInfoPage({ section }: SettingsPageProps) {
  const { state } = useAuth();
  return (
    <SettingsLayout section={section}>
      {state.status === 'authenticated' ? (
        <dl className="bg-card w-full divide-y rounded-xl border">
          <SettingsInfoRow icon={UserRound} label="Account name" value={state.user.name} color="text-violet-600 dark:text-violet-400" />
          <SettingsInfoRow icon={Mail} label="Email address" value={state.user.email} color="text-blue-600 dark:text-blue-400" />
          <SettingsInfoRow icon={ShieldCheck} label="Role" value={state.user.role === 'ADMIN' ? 'Administrator' : state.user.role} color="text-emerald-600 dark:text-emerald-400" />
          <SettingsInfoRow icon={Globe} label="Sign-in provider" value="Google" color="text-amber-600 dark:text-amber-400" />
        </dl>
      ) : <p role="status" className="text-muted-foreground text-sm">{state.status === 'checking' ? 'Loading account information…' : 'Account information is unavailable.'}</p>}
    </SettingsLayout>
  );
}
