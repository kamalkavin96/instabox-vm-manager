import { Clock, Timer, Activity, CalendarClock, Hash, Layers, ShieldCheck } from 'lucide-react';
import type { JobSummary } from '../api/jobManagerApi';
import JobManagerHeader from './JobManagerHeader';
import { JobStatus, jobTime } from './JobStatus';

export interface JobDetailProps {
  job: JobSummary;
  providerTitle: string;
  back: string;
  refreshing: boolean;
  refresh: () => void;
}

export default function GenericJobDetail({ job, providerTitle, back, refreshing, refresh }: JobDetailProps) {
  const fields = [
    { label: 'Job type', value: job.jobKey, icon: Layers },
    { label: 'Job ID', value: job.id, icon: Hash },
    { label: 'Enabled', value: job.enabled ? 'Yes' : 'No', icon: ShieldCheck },
    { label: 'Next run', value: jobTime(job.nextRunAt), icon: CalendarClock },
    { label: 'Last started', value: jobTime(job.lastStartedAt), icon: Clock },
    { label: 'Last finished', value: jobTime(job.lastFinishedAt), icon: Timer },
    { label: 'Last job heartbeat', value: jobTime(job.heartbeatAt), icon: Activity },
    { label: 'Runs / processed', value: `${job.runCount} / ${job.lastProcessedCount}`, icon: Activity },
  ];
  return <div className="w-full min-w-0 space-y-4">
    <JobManagerHeader title={job.name} subtitle={job.description} breadcrumb={`Tools / Job Manager / ${providerTitle}`}
      back={back} refreshing={refreshing} refresh={refresh} metadata={<JobStatus status={job.status} />} />
    <section className="rounded-xl border bg-card">
      <dl className="divide-y">
        {fields.map(({ label, value, icon: Icon }) => <div key={label} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
          <dt className="flex items-center gap-2 font-medium"><Icon size={17} className="text-blue-600 dark:text-blue-400" />{label}</dt>
          <dd className="min-w-0 break-all text-muted-foreground">{value}</dd>
        </div>)}
      </dl>
    </section>
    <p className="text-sm text-muted-foreground">{job.registered
      ? 'No custom management editor is registered for this job yet. This overview is read-only.'
      : 'The backend job definition is not registered. Configuration is unavailable.'}</p>
  </div>;
}
