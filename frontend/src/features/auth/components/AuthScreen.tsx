import { Boxes, Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { APP_CONFIG } from '@/config/appConfig';
import { useAuth } from '../context/AuthContext';

export default function AuthScreen() {
  const { state, retry } = useAuth();
  return (
    <main className="bg-background text-foreground flex min-h-svh items-center justify-center p-6">
      <div role="status" aria-live="polite" className="flex w-full max-w-sm flex-col items-center gap-4 text-center">
        <div className="bg-primary text-primary-foreground grid size-14 place-items-center rounded-xl shadow-sm">
          <Boxes className="size-8" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight">{APP_CONFIG.name}</h1>
        {state.status === 'error' ? (
          <>
            <p className="text-muted-foreground text-sm">We couldn’t verify your session. Check your connection and try again.</p>
            <Button variant="outline" onClick={retry}>Retry session check</Button>
          </>
        ) : (
          <div className="text-muted-foreground flex items-center gap-2 text-sm">
            <Loader2 className="size-4 motion-safe:animate-spin" />
            <span>Verifying your secure session…</span>
          </div>
        )}
        <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
          <ShieldCheck className="size-3.5" /> Secure workspace
        </div>
      </div>
    </main>
  );
}
