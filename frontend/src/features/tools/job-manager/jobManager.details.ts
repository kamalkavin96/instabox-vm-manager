import { lazy, type ComponentType } from 'react';
import type { JobSummary } from './api/jobManagerApi';
import GenericJobDetail, { type JobDetailProps } from './components/GenericJobDetail';

const InstaboxJobDetail = lazy(() => import('./providers/instabox/InstaboxJobDetail'));

// Specific job overrides take priority; panel and provider fallbacks are explicit.
// New providers can supply completely different page components.
const detailsByJob = new Map<string, ComponentType<JobDetailProps>>([
  ['instabox:auto-cycle', InstaboxJobDetail],
]);
const detailsByPanel = new Map<string, ComponentType<JobDetailProps>>([
  ['instabox:instabox-vm-cycle', InstaboxJobDetail],
]);
const detailsByProvider = new Map<string, ComponentType<JobDetailProps>>([
  ['instabox', InstaboxJobDetail],
]);

export function resolveJobDetail(job: JobSummary): ComponentType<JobDetailProps> {
  if (!job.registered) return GenericJobDetail;
  return detailsByJob.get(`${job.provider}:${job.jobKey}`)
    ?? (job.targetPanel ? detailsByPanel.get(`${job.provider}:${job.targetPanel}`) : undefined)
    ?? detailsByProvider.get(job.provider)
    ?? GenericJobDetail;
}
