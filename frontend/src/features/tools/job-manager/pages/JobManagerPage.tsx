import { useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import ProviderBrandIcon from '@/components/layout/sidebar/ProviderBrandIcon';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useJobCatalog } from '../api/jobManagerApi';
import JobManagerHeader from '../components/JobManagerHeader';
import { JobManagerEmpty, JobManagerError, JobManagerLoading } from '../components/JobManagerState';
import { listJobProviders } from '../jobManager.providers';
import { providerJobsPath } from '../jobManager.paths';

export default function JobManagerPage() {
  const result = useJobCatalog();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const jobs = result.data ?? [];
  const providers = listJobProviders(jobs);
  const query = search.trim().toLowerCase();
  const filtered = providers.filter(provider => !query || [provider.id, provider.title].some(value => value.toLowerCase().includes(query)));
  const hasCounts = result.data !== undefined && !result.isError;
  return <div className="w-full min-w-0 space-y-4">
    <JobManagerHeader title="Job Manager" subtitle="Manage automation jobs across providers." breadcrumb="Tools / Job Manager"
      refreshing={result.isFetching} refresh={() => void result.refetch()}
      metadata={<><span>{providers.length} providers</span><span>{hasCounts ? jobs.length : '—'} jobs</span></>} />
    {result.isError && <JobManagerError retry={() => void result.refetch()} />}
    {result.isLoading && <JobManagerLoading />}
    <section className="min-w-0 rounded-xl border bg-card">
      <div className="border-b p-3"><div className="relative w-full max-w-sm">
        <Search size={16} className="absolute top-2.5 left-3 text-muted-foreground" />
        <Input value={search} onChange={event => setSearch(event.target.value)} aria-label="Search providers" placeholder="Search providers…" className="h-9 pl-9" />
      </div></div>
      <Table>
        <TableHeader className="bg-muted/40"><TableRow>
          {['Provider', 'Jobs', 'Enabled', 'Disabled', 'Registration', ''].map((title, index) => <TableHead key={index}>{title}</TableHead>)}
        </TableRow></TableHeader>
        <TableBody>
          {filtered.map(provider => {
            const path = providerJobsPath(provider.id);
            const list = jobs.filter(job => job.provider === provider.id);
            const enabled = list.filter(job => job.enabled).length;
            return <TableRow key={provider.id} className="cursor-pointer hover:bg-muted/60"
              onClick={event => { if (!(event.target as HTMLElement).closest('a')) navigate(path); }}>
              <TableCell className="min-w-44"><Link className="flex items-center gap-3 font-medium hover:underline focus-visible:outline-ring" to={path}><ProviderBrandIcon group={provider} />{provider.title}</Link></TableCell>
              <TableCell className="tabular-nums">{hasCounts ? list.length : '—'}</TableCell>
              <TableCell className="tabular-nums text-emerald-600 dark:text-emerald-400">{hasCounts ? enabled : '—'}</TableCell>
              <TableCell className="tabular-nums text-muted-foreground">{hasCounts ? list.length - enabled : '—'}</TableCell>
              <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{hasCounts ? (list.length ? (list.some(job => job.registered) ? 'Jobs registered' : 'Definition missing') : 'No jobs registered') : 'Unavailable'}</TableCell>
              <TableCell><ChevronRight size={17} className="text-muted-foreground" /></TableCell>
            </TableRow>;
          })}
          {!filtered.length && <TableRow><TableCell colSpan={6}><JobManagerEmpty title="No matching providers" description="Change the provider search." /></TableCell></TableRow>}
        </TableBody>
      </Table>
    </section>
  </div>;
}
