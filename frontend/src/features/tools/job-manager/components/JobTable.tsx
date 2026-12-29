import { useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { JobSummary } from '../api/jobManagerApi';
import { jobDetailPath } from '../jobManager.paths';
import { JobStatus, jobTime } from './JobStatus';
import { JobManagerEmpty } from './JobManagerState';

export default function JobTable({ jobs }: { jobs: readonly JobSummary[] }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const navigate = useNavigate();
  const query = search.trim().toLowerCase();
  const rows = jobs.filter(job => (
    (filter === 'all' || (filter === 'enabled' ? job.enabled : !job.enabled)) &&
    (!query || [job.name, job.jobKey, job.description, job.status].some(value => value.toLowerCase().includes(query)))
  ));
  return <section className="min-w-0 rounded-xl border bg-card">
    <div className="flex flex-wrap items-center gap-3 border-b p-3">
      <div className="relative min-w-40 flex-1">
        <Search size={16} className="absolute top-2.5 left-3 text-muted-foreground" />
        <Input value={search} onChange={event => setSearch(event.target.value)} className="h-9 pl-9" placeholder="Search jobs…" aria-label="Search jobs" />
      </div>
      <select aria-label="Filter jobs by enabled state" value={filter} onChange={event => setFilter(event.target.value)} className="h-9 rounded-md border border-input bg-background px-3 text-sm">
        <option value="all">All jobs</option><option value="enabled">Enabled</option><option value="disabled">Disabled</option>
      </select>
      <span className="text-xs text-muted-foreground">{rows.length} of {jobs.length} jobs</span>
    </div>
    <Table>
      <TableHeader className="bg-muted/40"><TableRow>
        {['Job', 'Job type', 'Configuration', 'Status', 'Next run', 'Last finished', 'Runs', ''].map((title, index) =>
          <TableHead key={index} className="whitespace-nowrap">{title}</TableHead>)}
      </TableRow></TableHeader>
      <TableBody>
        {rows.map(job => {
          const path = jobDetailPath(job.provider, job.jobKey);
          return <TableRow key={job.id} className="cursor-pointer hover:bg-muted/60"
            onClick={event => { if (!(event.target as HTMLElement).closest('a')) navigate(path); }}>
            <TableCell className="min-w-48 max-w-80">
              <Link to={path} className="block font-medium hover:underline focus-visible:outline-ring">{job.name}</Link>
              <p className="text-xs text-muted-foreground line-clamp-1">{job.description}</p>
            </TableCell>
            <TableCell className="whitespace-nowrap font-mono text-xs">{job.jobKey}</TableCell>
            <TableCell className="whitespace-nowrap text-xs">{job.enabled ? 'Enabled' : 'Disabled'}{!job.registered && ' · Unregistered'}</TableCell>
            <TableCell><JobStatus status={job.status} /></TableCell>
            <TableCell className="whitespace-nowrap text-xs">{jobTime(job.nextRunAt)}</TableCell>
            <TableCell className="whitespace-nowrap text-xs">{jobTime(job.lastFinishedAt)}</TableCell>
            <TableCell className="tabular-nums">{job.runCount}</TableCell>
            <TableCell><ChevronRight size={17} className="text-muted-foreground" /></TableCell>
          </TableRow>;
        })}
        {!rows.length && <TableRow><TableCell colSpan={8}>
          <JobManagerEmpty title={jobs.length ? 'No matching jobs' : 'No jobs registered'} description={jobs.length ? 'Change the search or filter.' : 'This provider has no scheduler jobs yet.'} />
        </TableCell></TableRow>}
      </TableBody>
    </Table>
  </section>;
}
