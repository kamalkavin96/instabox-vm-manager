import { Suspense } from 'react';
import { useParams } from 'react-router-dom';
import { useJobCatalog } from '../api/jobManagerApi';
import JobManagerHeader from '../components/JobManagerHeader';
import { JobManagerEmpty, JobManagerError, JobManagerLoading } from '../components/JobManagerState';
import { resolveJobDetail } from '../jobManager.details';
import { listJobProviders } from '../jobManager.providers';
import { JOB_MANAGER_PATH, providerJobsPath } from '../jobManager.paths';

export default function JobDetailPage() {
  const { providerId, jobKey } = useParams<{ providerId: string; jobKey: string }>();
  const result = useJobCatalog();
  const jobs = result.data ?? [];
  const job = jobs.find(item => item.provider === providerId && item.jobKey === jobKey);
  const provider = listJobProviders(jobs).find(item => item.id === providerId);
  const back = providerId ? providerJobsPath(providerId) : JOB_MANAGER_PATH;
  if (!job) {
    return <div className="w-full min-w-0 space-y-4">
      <JobManagerHeader title="Job details" breadcrumb="Tools / Job Manager" back={back}
        refreshing={result.isFetching} refresh={() => void result.refetch()} />
      {result.isError ? <JobManagerError retry={() => void result.refetch()} /> :
        !result.data ? <JobManagerLoading /> :
        <section className="rounded-xl border"><JobManagerEmpty title="Job not found" description="Go back to the provider's job list." /></section>}
    </div>;
  }
  const Detail = resolveJobDetail(job);
  return <>
    {result.isError && <JobManagerError retry={() => void result.refetch()} />}
    <Suspense fallback={<JobManagerLoading />}>
      <Detail key={job.id} job={job} providerTitle={provider?.title ?? job.provider} back={back}
        refreshing={result.isFetching} refresh={() => void result.refetch()} />
    </Suspense>
  </>;
}
