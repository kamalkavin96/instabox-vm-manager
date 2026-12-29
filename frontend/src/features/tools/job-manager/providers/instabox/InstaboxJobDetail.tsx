import ManagerPage from '@/features/instabox/manager/pages/ManagerPage';
import type { JobDetailProps } from '../../components/GenericJobDetail';

/** Use the existing provider-specific configuration, machine targets and worker panels. */
export default function InstaboxJobDetail({ job, back }: JobDetailProps) {
  return <ManagerPage key={job.id} jobKey={job.jobKey} backHref={back} />;
}
