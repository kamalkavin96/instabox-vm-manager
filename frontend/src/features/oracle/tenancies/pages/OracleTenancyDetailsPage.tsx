import { DetailIcon } from "../../shared/components/OracleDashboard";
import { NetworkTopology } from '../../workspace/OracleNetwork';
import OracleResourceGrid from '../../shared/components/OracleResourceGrid';
import { useState } from 'react';

import { useNavigate, useParams } from 'react-router-dom';

import {
  ArrowLeft,
  Cloud,
  Copy,
  FolderTree,
  Globe2,
  KeyRound,
  Pencil,
  Server,
  ShieldCheck,
  Trash2,
  Loader2,
} from 'lucide-react';

import { toast } from 'sonner';

import AppPageHeader from '@/components/common/AppPageHeader';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import {
  useGetOracleTenancyQuery,
  useVerifyOracleTenancyMutation,
} from '../api/oracleTenancyApi';

import {
  copyToClipboard,
  formatDate,
  getErrorMessage,
  getRegionLabel,
} from '../utils/tenancy.utils';

import TenancyStatusBadge from '../components/TenancyStatusBadge';
import TenancyFormModal from '../components/TenancyFormModal';
import DeleteTenancyModal from '../components/DeleteTenancyModal';
import SyncTenancyButton from '../components/SyncTenancyButton';
import TenancyRegionsTable from '../components/TenancyRegionsTable';
import TenancyUserDetails from '../components/TenancyUserDetails';
import TenancyJsonPanel from '../components/TenancyJsonPanel';

import {
  useGetOracleCompartmentsByTenancyQuery,
} from '../../compartments';

import {
  useGetOracleInstancesByTenancyQuery,
} from '../../instances';





// ======================================================
// Oracle Tenancy Details Page
// ======================================================

export default function OracleTenancyDetailsPage() {
  const { tenancyId = '' } = useParams<{
    tenancyId: string;
  }>();

  const navigate = useNavigate();

  // --------------------------------------------------
  // Local State
  // --------------------------------------------------

  const [activeTab, setActiveTab] = useState('overview');

  const [editOpen, setEditOpen] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);

  // --------------------------------------------------
  // Tenancy API
  // --------------------------------------------------

  const {
    currentData: tenancy,

    isLoading,

    isFetching,

    error,

    refetch,
  } = useGetOracleTenancyQuery(
    tenancyId,

    {
      skip: !tenancyId,
    }
  );

  // --------------------------------------------------
  // HeatWave API
  // --------------------------------------------------



  // --------------------------------------------------
  // Compartment API
  // --------------------------------------------------

  const compartmentsQuery = useGetOracleCompartmentsByTenancyQuery(
    tenancyId,

    {
      skip: !tenancyId || !tenancy,
    }
  );

  const compartmentCount = compartmentsQuery.currentData?.filter(
    (item) => !item.rootCompartment && item.lifecycleState !== 'DELETED'
  ).length;

  // --------------------------------------------------
  // Compute Instance API
  // --------------------------------------------------

  const instancesQuery = useGetOracleInstancesByTenancyQuery(
    tenancyId,

    {
      skip: !tenancyId || !tenancy,
    }
  );

  const instanceCount = instancesQuery.currentData?.filter(
    (item) => item.lifecycleState !== 'TERMINATED'
  ).length;

  const runningInstanceCount = instancesQuery.currentData?.filter(
    (item) => item.lifecycleState === 'RUNNING'
  ).length;

  // --------------------------------------------------
  // STORAGE BUCKER API
  // --------------------------------------------------



  // --------------------------------------------------
  // Mutations
  // --------------------------------------------------

  const [verify, { isLoading: verifying }] = useVerifyOracleTenancyMutation();

  // --------------------------------------------------
  // Event Handlers
  // --------------------------------------------------

  async function handleVerify() {
    if (!tenancyId) return;

    try {
      const result = await verify(tenancyId).unwrap();

      if (result.verified) {
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Verification failed'));
    }
  }



  // --------------------------------------------------
  // Loading State
  // --------------------------------------------------

  if (isLoading || (isFetching && !tenancy)) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-16 w-full" />

        <Skeleton className="h-48 w-full" />

        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  // --------------------------------------------------
  // Error State
  // --------------------------------------------------

  if (error || !tenancy) {
    return (
      <div className="space-y-4">
        <Button
          variant="ghost"

          onClick={() => navigate('/oracle/tenancies')}
        >
          <ArrowLeft className="size-4" />
          Back to Tenancies
        </Button>

        <div className="rounded-lg border p-10 text-center">
          <p className="text-destructive">
            {getErrorMessage(error, 'Oracle tenancy not found')}
          </p>

          {tenancyId && (
            <Button
              className="mt-2"

              variant="outline"

              disabled={isFetching}

              onClick={() => void refetch()}
            >
              {isFetching && <Loader2 className="size-4 animate-spin" />}
              Retry
            </Button>
          )}
        </div>
      </div>
    );
  }

  // ==================================================
  // Page
  // ==================================================

  return (
    <div className="oracle-density space-y-3">
      {/* Page Header */}

      <AppPageHeader
        title={tenancy.accountName}

        subtitle="Oracle Cloud Infrastructure tenancy management"

        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"

              onClick={() => navigate('/oracle/tenancies')}
            >
              <ArrowLeft className="size-4" />
              Back
            </Button>

            <SyncTenancyButton tenancyId={tenancyId} />

            <Button
              variant="outline"

              onClick={() => setEditOpen(true)}
            >
              <Pencil className="size-4" />
              Edit
            </Button>

            <Button
              variant="outline"

              className="text-destructive"

              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="size-4" />
              Remove
            </Button>
          </div>
        }
      />

      {/* Tenancy Summary */}

      <Card size="sm">
        <CardContent className="oracle-detail-hero p-2">
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex size-10 shrink-0 items-center justify-center
                rounded-lg bg-muted text-muted-foreground"
            >
              <Cloud className="size-6" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-lg font-semibold">
                  {tenancy.accountName}
                </h2>

                <TenancyStatusBadge verified={tenancy.credentialsVerified} />
              </div>

              <p className="text-muted-foreground mt-1">
                {tenancy.tenancyName ?? 'Oracle Cloud'}
              </p>

              <p className="mt-1 text-xs">
                {tenancy.description || 'No description'}
              </p>

              {/* Summary Badges */}

              <div className="mt-1 flex flex-wrap gap-2">
                <Badge variant="secondary">
                  <Globe2 className="mr-1 size-3" />

                  {getRegionLabel(tenancy.region)}
                </Badge>

                <Badge variant="outline">
                  <KeyRound className="mr-1 size-3" />
                  RSA API Authentication
                </Badge>

                {compartmentCount !== undefined &&
                  !compartmentsQuery.isError && (
                    <Badge variant="outline">
                      <FolderTree className="mr-1 size-3" />
                      {compartmentCount} Compartments
                    </Badge>
                  )}

                {instanceCount !== undefined && !instancesQuery.isError && (
                  <Badge variant="outline">
                    <Server className="mr-1 size-3" />
                    {instanceCount} Instances
                  </Badge>
                )}

                {runningInstanceCount !== undefined &&
                  !instancesQuery.isError && (
                    <Badge
                      variant="outline"
                      className="border-emerald-500/30 text-emerald-600"
                    >
                      <span
                        className="mr-1.5 size-2 rounded-full bg-emerald-500"
                      />
                      {runningInstanceCount} Running
                    </Badge>
                  )}
              </div>
            </div>

            {/* Verify Credentials */}

            <Button
              variant="outline"

              disabled={verifying}

              onClick={() => void handleVerify()}
            >
              {verifying ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ShieldCheck className="size-4" />
              )}

              {verifying ? 'Verifying...' : 'Verify Credentials'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Details Tabs */}

      <Tabs
        value={activeTab}

        onValueChange={setActiveTab}

        className="space-y-3"
      >
        <div className="overflow-x-auto">
          <TabsList variant="line" className="oracle-tabs">
            <TabsTrigger value="overview"><DetailIcon label="name"/>Overview</TabsTrigger>

            <TabsTrigger value="credentials"><DetailIcon label="credential"/>Credentials</TabsTrigger>

            <TabsTrigger value="regions"><DetailIcon label="region"/>Regions</TabsTrigger>

            <TabsTrigger value="iam-user"><DetailIcon label="user"/>IAM User</TabsTrigger>

            <TabsTrigger value="resources"><DetailIcon label="storage"/>Resources</TabsTrigger>
          <TabsTrigger value="network"><DetailIcon label="network"/>Network</TabsTrigger>

            <TabsTrigger value="raw"><DetailIcon label="id"/>Raw JSON</TabsTrigger>
          </TabsList>
        </div>

        {/* ======================================
                    Overview
                ====================================== */}

        <TabsContent value="overview">
          <div className="grid gap-3 xl:grid-cols-2">
            <Card size="sm">
              <CardHeader>
                <CardTitle>Tenancy Information</CardTitle>
              </CardHeader>

              <CardContent className="space-y-3">
                <DetailField label="Account Name" value={tenancy.accountName} />

                <DetailField label="Tenancy Name" value={tenancy.tenancyName} />

                <DetailField
                  label="Tenancy OCID"
                  value={tenancy.tenancyId}
                  copyable
                  mono
                />

                <DetailField label="Description" value={tenancy.description} />
              </CardContent>
            </Card>

            <Card size="sm">
              <CardHeader>
                <CardTitle>Region Information</CardTitle>
              </CardHeader>

              <CardContent className="space-y-3">
                <DetailField
                  label="Default Region"
                  value={getRegionLabel(tenancy.region)}
                />

                <DetailField
                  label="Default Region ID"
                  value={tenancy.region}
                  copyable
                />

                <DetailField
                  label="Home Region"
                  value={getRegionLabel(tenancy.homeRegionName)}
                />

                <DetailField
                  label="Home Region Key"
                  value={tenancy.homeRegionKey}
                />
              </CardContent>
            </Card>

            <Card size="sm" className="xl:col-span-2">
              <CardHeader>
                <CardTitle>Activity Information</CardTitle>
              </CardHeader>

              <CardContent className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <DetailField
                  label="Registered At"
                  value={formatDate(tenancy.registeredAt)}
                />

                <DetailField
                  label="Updated At"
                  value={formatDate(tenancy.updatedAt)}
                />

                <DetailField
                  label="Last Verified"
                  value={formatDate(tenancy.verifiedAt)}
                />

                <DetailField
                  label="Last Synchronized"
                  value={formatDate(tenancy.syncedAt)}
                />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ======================================
                    Credentials
                ====================================== */}

        <TabsContent value="credentials">
          <Card size="sm">
            <CardHeader>
              <CardTitle>API Signing Credentials</CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
              <DetailField
                label="User OCID"
                value={tenancy.userId}
                copyable
                mono
              />

              <DetailField
                label="Fingerprint"
                value={tenancy.fingerprint}
                copyable
                mono
              />

              <DetailField
                label="Authentication Type"
                value="RSA API Signing Key"
              />

              <DetailField
                label="Private Key"
                value="Encrypted on server · Not retrievable"
              />

              <DetailField
                label="Last Verification"
                value={formatDate(tenancy.verifiedAt)}
              />

              <div className="flex flex-wrap gap-2 border-t pt-5">
                <Button
                  variant="outline"

                  disabled={verifying}

                  onClick={() => void handleVerify()}
                >
                  {verifying ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="size-4" />
                  )}

                  {verifying ? 'Verifying...' : 'Verify Credentials'}
                </Button>

                <Button onClick={() => setEditOpen(true)}>
                  <Pencil className="size-4" />
                  Replace Credentials
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ======================================
                    Regions
                ====================================== */}

        <TabsContent value="regions">
          {activeTab === 'regions' && (
            <TenancyRegionsTable
              tenancyId={tenancyId}

              defaultRegion={tenancy.region}
            />
          )}
        </TabsContent>

        {/* ======================================
                    IAM User
                ====================================== */}

        <TabsContent value="iam-user">
          {activeTab === 'iam-user' && (
            <TenancyUserDetails tenancyId={tenancyId} />
          )}
        </TabsContent>

        {/* ======================================
                    Resources
                ====================================== */}

        <TabsContent value="network"><div className="mb-2"><Button size="sm" variant="outline" onClick={()=>navigate("/oracle/security?"+new URLSearchParams({tenancyId}))}>Manage network security</Button></div>{activeTab === 'network' && <NetworkTopology tenancyId={tenancyId}/>}</TabsContent>
        <TabsContent value="resources">
          <OracleResourceGrid tenancyId={tenancyId} />
        </TabsContent>

        {/* ======================================
                    Raw JSON
                ====================================== */}

        <TabsContent value="raw">
          {activeTab === 'raw' && <TenancyJsonPanel tenancyId={tenancyId} />}
        </TabsContent>
      </Tabs>

      {/* Edit Tenancy Modal */}

      <TenancyFormModal
        open={editOpen}

        onOpenChange={setEditOpen}

        tenancy={tenancy}
      />

      {/* Delete Tenancy Modal */}

      <DeleteTenancyModal
        open={deleteOpen}

        onOpenChange={setDeleteOpen}

        tenancy={tenancy}

        onDeleted={() =>
          navigate('/oracle/tenancies', {
            replace: true,
          })
        }
      />
    </div>
  );
}

// ======================================================
// Reusable Detail Field
// ======================================================

interface DetailFieldProps {
  label: string;

  value?: string | null;

  copyable?: boolean;

  mono?: boolean;
}

function DetailField({
  label,

  value,

  copyable = false,

  mono = false,
}: DetailFieldProps) {
  return (
    <div className="oracle-detail-row">
      <p className="flex items-center gap-2 text-muted-foreground text-xs"><DetailIcon label={label}/>{label}</p>

      <div className="flex items-center gap-2">
        <p
          className={`min-w-0 flex-1 text-sm font-medium break-all ${
            mono ? 'font-mono' : ''
          }`}
        >
          {value || '—'}
        </p>

        {copyable && value && (
          <Button
            variant="ghost"

            size="icon"

            className="size-7 shrink-0"

            aria-label={`Copy ${label}`}

            onClick={() => void copyToClipboard(value, label)}
          >
            <Copy className="size-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}

