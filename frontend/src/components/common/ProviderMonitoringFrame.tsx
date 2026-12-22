import { useEffect, useState } from 'react';

interface ProviderMonitoringFrameProps {
  title: string;
  url?: string;
  envKey: string;
}

function getCurrentTheme(): 'dark' | 'light' {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

export default function ProviderMonitoringFrame({
  title,
  url,
  envKey,
}: ProviderMonitoringFrameProps) {
  const [theme, setTheme] = useState(getCurrentTheme);

  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(getCurrentTheme()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, []);

  let frameUrl: URL | undefined;
  if (url?.trim()) {
    try {
      const parsed = new URL(url.trim());
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        parsed.searchParams.set('embedded', 'true');
        parsed.searchParams.set('theme', theme);
        frameUrl = parsed;
      }
    } catch {
      // An invalid or missing URL should not load Cloud Manager recursively.
    }
  }

  if (!frameUrl) {
    return (
      <div className="flex min-h-72 flex-col items-center justify-center gap-2 rounded-md border border-dashed p-6 text-center">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">
          Configure a valid HTTP or HTTPS monitoring URL.
        </p>
        <code className="break-all rounded bg-muted px-2 py-1 text-xs">
          {envKey}
        </code>
        <p className="text-xs text-muted-foreground">
          Restart the Vite development server or rebuild the frontend after changing the environment variable.
        </p>
      </div>
    );
  }

  return (
    <iframe
      src={frameUrl.toString()}
      title={title}
      data-slot="monitoring-frame"
      className="block size-full border-0"
      allowFullScreen
      referrerPolicy="no-referrer"
    />
  );
}
