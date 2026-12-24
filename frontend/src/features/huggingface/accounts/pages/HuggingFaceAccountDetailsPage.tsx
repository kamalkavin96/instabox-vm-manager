import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Loader2, RefreshCw, UserRound, Brain, Database, Boxes, HardDrive, ExternalLink, Trash2, KeyRound } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { errorMessage } from '../../shared/hubManagementApi';
import { skipToken } from '@reduxjs/toolkit/query';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import ResourceDetailHeader from '../../shared/ResourceDetailHeader';
import AppCopyButton from '@/components/common/AppCopyButton';
import { useGetHuggingFaceAccountQuery, useSyncHuggingFaceAccountMutation } from '../api/huggingFaceAccountApi';
import { PlanBadge, AccessBadge, VerificationBadge, BillingBadge } from '../components/AccountBadges';
import DeleteAccountModal from '../components/DeleteAccountModal';
import WorkspaceTabs, { type WorkspaceTab } from '../../shared/WorkspaceTabs';
import S3CredentialsPanel from '../../shared/S3CredentialsPanel';
import HuggingFaceSpacesPage from '../../spaces/pages/HuggingFaceSpacesPage';
import HuggingFaceBucketsPage from '../../buckets/pages/HuggingFaceBucketsPage';
import HuggingFaceRepositoriesPage from '../../repositories/pages/HuggingFaceRepositoriesPage';

const tabs: WorkspaceTab[] = [
  { value: 'overview', label: 'Overview', icon: UserRound },
  { value: 'models', label: 'Models', icon: Brain },
  { value: 'datasets', label: 'Datasets', icon: Database },
  { value: 'spaces', label: 'Spaces', icon: Boxes },
  { value: 'buckets', label: 'Buckets', icon: HardDrive },
  { value: 's3', label: 'S3 credentials', icon: KeyRound },
];
export default function HuggingFaceAccountDetailsPage() {
  const { accountId } = useParams<{ accountId: string }>();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = tabs.some(t => t.value === params.get('tab')) ? params.get('tab')! : 'overview';
  const changeTab = (value: string) => {
    if (!tabs.some(t => t.value === value)) return;
    const next = new URLSearchParams(params);
    if (value === 'overview') next.delete('tab'); else next.set('tab', value);
    setParams(next, { replace: true });
  };
  const [remove, setRemove] = useState(false);
  const q = useGetHuggingFaceAccountQuery(accountId ?? skipToken);
  const account = q.currentData;
  const [sync, syncing] = useSyncHuggingFaceAccountMutation();
  const syncAccount = async () => {
    if (!accountId || syncing.isLoading || q.isFetching) return;
    try { await sync(accountId).unwrap(); toast.success('Account synchronized'); }
    catch (e) { toast.error(errorMessage(e)); }
  };
  if (q.isLoading || (q.isFetching && !account)) return <div className="flex min-h-64 items-center justify-center"><Loader2 className="size-6 animate-spin text-muted-foreground"/></div>;
  if (!account) return <div className="rounded-lg border p-6 text-center space-y-3"><p>Unable to load account.</p><Button variant="outline" onClick={() => navigate('/huggingface/accounts')}><ArrowLeft className="size-4"/> Accounts</Button></div>;
  const details = [
    { label: 'Account ID', value: account.accountId, copy: true },
    { label: 'Username', value: account.name, copy: true },
    { label: 'Full name', value: account.fullname },
    { label: 'Email', value: account.email, copy: true },
    { label: 'Email verification', value: <VerificationBadge account={account}/> },
    { label: 'Subscription', value: <PlanBadge account={account}/> },
    { label: 'Billing mode', value: account.billingMode },
    { label: 'Payment enabled', value: account.canPay == null ? 'Unknown' : account.canPay ? 'Yes' : 'No' },
    { label: 'Token name', value: account.tokenDisplayName },
    { label: 'Token permission', value: <AccessBadge account={account}/> },
    { label: 'Last synced', value: account.syncedAt ? new Date(account.syncedAt).toLocaleString() : 'Never' },
  ];
  return <div className="w-full min-w-0 space-y-4">
    <ResourceDetailHeader title={account.fullname || account.name} subtitle={`@${account.name}`} icon={<Avatar className="size-9 border"><AvatarImage src={account.avatarUrl ?? undefined} alt={account.name}/><AvatarFallback>{account.name.slice(0,2).toUpperCase()}</AvatarFallback></Avatar>} syncedAt={account.syncedAt} badges={<><PlanBadge account={account}/><VerificationBadge account={account}/><AccessBadge account={account}/><BillingBadge account={account}/></>}
      actions={<><Button variant="outline" onClick={() => navigate('/huggingface/accounts')}><ArrowLeft className="size-4"/> Accounts</Button><Button variant="outline" disabled={q.isFetching || syncing.isLoading} onClick={() => void q.refetch()}><RefreshCw className={`size-4 ${q.isFetching ? 'animate-spin' : ''}`}/> Refresh</Button><Button disabled={syncing.isLoading || q.isFetching} onClick={() => void syncAccount()}><RefreshCw className={`size-4 ${syncing.isLoading ? 'animate-spin' : ''}`}/>{syncing.isLoading ? 'Syncing…' : 'Sync'}</Button><Button variant="outline" asChild><a href={'https://huggingface.co/'+encodeURIComponent(account.name)} target="_blank" rel="noreferrer"><ExternalLink className="size-4"/> Open in Hub</a></Button><Button variant="destructive" disabled={syncing.isLoading || q.isFetching} onClick={() => setRemove(true)}><Trash2 className="size-4"/> Remove</Button></>}/>
    {q.isError && <p role="alert" className="text-sm text-destructive">Refresh failed; showing last loaded account information.</p>}
    <Tabs value={tab} onValueChange={changeTab} className="w-full min-w-0 space-y-4">
      <WorkspaceTabs tabs={tabs} label="Account resources"/>
      <TabsContent value="overview" className="mt-0">
        <section className="rounded-lg border bg-card">
          <div className="border-b px-4 py-3 font-medium text-sm">Account information</div>
          <dl className="grid gap-5 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {details.map(({label, value, copy}) => <div key={label} className="min-w-0 space-y-1"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="flex items-center gap-1.5 text-sm font-medium break-all">{value ?? '—'}{copy && typeof value === 'string' && value && <AppCopyButton value={value} label={label}/>}</dd></div>)}
          </dl>
        </section>
      </TabsContent>
      <TabsContent value="models" className="mt-0">{tab === 'models' && <HuggingFaceRepositoriesPage key={account.accountId+'models'} kind="models" accountId={account.accountId} embedded/>}</TabsContent>
      <TabsContent value="datasets" className="mt-0">{tab === 'datasets' && <HuggingFaceRepositoriesPage key={account.accountId+'datasets'} kind="datasets" accountId={account.accountId} embedded/>}</TabsContent>
      <TabsContent value="spaces" className="mt-0">{tab === 'spaces' && <HuggingFaceSpacesPage key={account.accountId} accountId={account.accountId} embedded/>}</TabsContent>
      <TabsContent value="buckets" className="mt-0">{tab === 'buckets' && <HuggingFaceBucketsPage key={account.accountId} accountId={account.accountId} embedded/>}</TabsContent>
      <TabsContent value="s3" className="mt-0">{tab==='s3'&&<S3CredentialsPanel key={account.accountId} accountId={account.accountId}/>}</TabsContent>
    </Tabs>
    <DeleteAccountModal account={remove ? account : null} onClose={() => setRemove(false)} onRemoved={() => navigate('/huggingface/accounts')}/>
  </div>;
}
