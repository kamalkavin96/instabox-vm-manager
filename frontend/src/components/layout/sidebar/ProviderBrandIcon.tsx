import { useState } from 'react';
import { Boxes, Cloud, Bot, Circle, Network, Globe, Server, Database, Layers, Triangle, Zap, type LucideIcon } from 'lucide-react';
import type { NavigationGroup } from './sidebar.types';
import { providerBrandAssets } from './providerBrandAssets';
import { cn } from '@/lib/utils';

// All brand presentation is centralized here. Navigation configuration and
// route/child icons stay unchanged. New providers fall back to group.icon.
const fallback: Record<string, { icon: LucideIcon; color: string }> = {
  instabox: { icon: Boxes, color: '#2563EB' },
  cloudflare: { icon: Cloud, color: '#F38020' },
  huggingface: { icon: Bot, color: '#D97706' },
  oracle: { icon: Circle, color: '#C74634' },
  tailscale: { icon: Network, color: '#52525B' },
  gcp: { icon: Globe, color: '#4285F4' },
  aws: { icon: Cloud, color: '#E88900' },
  aiven: { icon: Server, color: '#DC2626' },
  'mongodb-atlas': { icon: Database, color: '#07864A' },
  render: { icon: Layers, color: '#6151E8' },
  vercel: { icon: Triangle, color: '#18181B' },
  azure: { icon: Cloud, color: '#0078D4' },
  amplify: { icon: Zap, color: '#E95912' },
  koyeb: { icon: Layers, color: '#171717' },
};

function LocalBrandImage({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      draggable={false}
      className="absolute inset-0 h-full w-full rounded-[3px] bg-inherit object-contain p-[2px]"
      onError={() => setFailed(true)}
    />
  );
}

export default function ProviderBrandIcon({ group, collapsed = false }: {
  group: NavigationGroup;
  collapsed?: boolean;
}) {
  const asset = providerBrandAssets[group.id];
  const replacement = fallback[group.id];
  const Fallback = replacement?.icon ?? group.icon;
  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[4px]',
        collapsed ? 'size-[22px]' : 'size-5',
        asset?.darkTile ? 'bg-[#171717]' : 'bg-white',
      )}
    >
      <Fallback size={collapsed ? 18 : 16} color={asset?.darkTile ? '#FFFFFF' : replacement?.color ?? '#64748B'} strokeWidth={2} />
      {asset && <LocalBrandImage key={asset.src} src={asset.src} />}
    </span>
  );
}
