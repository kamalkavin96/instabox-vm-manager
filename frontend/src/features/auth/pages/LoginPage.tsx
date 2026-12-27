import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Boxes, ShieldCheck, ArrowRight } from 'lucide-react';
import { APP_CONFIG } from '@/config/appConfig';
import { Button } from '@/components/ui/button';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/authApi';

function internalPath(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') ||
      value.includes('\\') || /[\x00-\x1f]/.test(value) || value.split(/[?#]/)[0] === '/login') return '/';
  return value;
}
function savedPath(): string {
  try { return internalPath(sessionStorage.getItem('im:return-to')); } catch { return '/'; }
}

export default function LoginPage() {
  const { state } = useAuth();
  const location = useLocation();
  const [redirecting, setRedirecting] = useState(false);
  const [returnTo] = useState(savedPath);
  const error = new URLSearchParams(location.search).get('error');

  useEffect(() => {
    if (state.status === 'authenticated') {
      try { sessionStorage.removeItem('im:return-to'); } catch { /* storage optional */ }
    }
  }, [state.status]);
  if (state.status === 'authenticated') return <Navigate to={returnTo} replace />;

  function signIn() {
    const from = (location.state as { from?: unknown } | null)?.from;
    try { sessionStorage.setItem('im:return-to', from ? internalPath(from) : returnTo); } catch { /* optional */ }
    setRedirecting(true);
    authApi.login();
  }

  return (
    <main className="bg-background text-foreground flex min-h-svh items-center justify-center p-5">
      <section className="bg-card text-card-foreground w-full max-w-sm rounded-xl border p-7 shadow-sm sm:p-8">
        <div className="bg-primary text-primary-foreground mb-5 grid size-12 place-items-center rounded-lg">
          <Boxes className="size-7" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight">{APP_CONFIG.name}</h1>
        <p className="text-muted-foreground mt-1.5 text-sm">Sign in to your infrastructure workspace.</p>
        {error && (
          <p role="alert" className="border-destructive/30 text-destructive mt-5 rounded-md border p-3 text-sm">
            {error === 'account' ? 'This Google account is not authorized to access the workspace.' :
              'Google sign-in could not be completed. Please try again.'}
          </p>
        )}
        <Button className="mt-7 h-11 w-full justify-between" variant="outline" disabled={redirecting} onClick={signIn}>
          <span className="flex items-center gap-3">
            <span className="text-base font-bold text-[#4285f4]" aria-hidden="true">G</span>
            {redirecting ? 'Connecting to Google…' : 'Continue with Google'}
          </span>
          <ArrowRight className="size-4" />
        </Button>
        <div className="text-muted-foreground mt-6 flex items-center gap-2 border-t pt-4 text-xs">
          <ShieldCheck className="size-4 shrink-0" /> Access is restricted to the authorized account.
        </div>
      </section>
    </main>
  );
}
