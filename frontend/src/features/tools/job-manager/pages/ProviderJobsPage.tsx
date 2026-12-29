import { useParams } from 'react-router-dom';
import ProviderBrandIcon from '@/components/layout/sidebar/ProviderBrandIcon';
import { useJobCatalog } from '../api/jobManagerApi';
import JobManagerHeader from '../components/JobManagerHeader';
import { JobManagerEmpty, JobManagerError, JobManagerLoading } from '../components/JobManagerState';
import JobTable from '../components/JobTable';
import { listJobProviders } from '../jobManager.providers';
import { JOB_MANAGER_PATH } from '../jobManager.paths';

export default function ProviderJobsPage() {
  const { providerId } = useParams<{ providerId: string }>();
  const result = useJobCatalog();
  const all = result.data ?? [];
  const provider = listJobProviders(all).find(item => item.id === providerId);
  const jobs = all.filter(job => job.provider === providerId);
  return <div className="w-full min-w-0 space-y-4">
    <JobManagerHeader title={provider ? `${provider.title} jobs` : 'Provider jobs'} subtitle="Select a job to manage its configuration and execution details."
      breadcrumb="Tools / Job Manager" icon={provider && <ProviderBrandIcon group={provider} />}
      back={JOB_MANAGER_PATH} refreshing={result.isFetching} refresh={() => void result.refetch()}
      metadata={result.data && !result.isError && <><span>{jobs.length} jobs</span><span>{jobs.filter(job => job.enabled).length} enabled</span></>} />
    {result.isError ? <JobManagerError retry={() => void result.refetch()} /> :
      !result.data ? <JobManagerLoading /> :
      !provider ? <section className="rounded-xl border"><JobManagerEmpty title="Provider not found" description="Go back to the provider list." /></section> :
      <JobTable key={provider.id} jobs={jobs} />}
  </div>;
}
