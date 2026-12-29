import { Server } from 'lucide-react';
import { navigationGroups } from '@/components/layout/sidebar/sidebar.config';
import type { NavigationGroup } from '@/components/layout/sidebar/sidebar.types';
import type { JobSummary } from './api/jobManagerApi';

export function listJobProviders(jobs: readonly JobSummary[]): NavigationGroup[] {
  const providers = new Map<string, NavigationGroup>();
  for (const group of navigationGroups) {
    if (group.kind !== 'workspace' && group.id !== 'tools') providers.set(group.id, group);
  }
  // A newly registered backend provider is visible even before its sidebar exists.
  for (const job of jobs) {
    if (!providers.has(job.provider)) {
      providers.set(job.provider, {
        id: job.provider, title: job.provider, icon: Server, kind: 'provider', items: [],
      });
    }
  }
  return Array.from(providers.values()).sort((left, right) =>
    left.title.localeCompare(right.title));
}
