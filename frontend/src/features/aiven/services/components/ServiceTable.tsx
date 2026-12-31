import { useMemo, useState } from 'react';

import {
  MoreHorizontal,
  Power,
  PowerOff,
  RefreshCw,
  ListChecks,
  X,
  ExternalLink,
  Copy,
  Trash2,
  Database,
  Activity,
  ChevronDown,
  Pencil,
  type LucideIcon,
} from 'lucide-react';

import { Link } from 'react-router-dom';
import { toast } from 'sonner';

import {
  AppDataTable,
  type AppTableColumn,
} from '@/components/common/AppDataTable';

import { AppTableToolbar } from '@/components/common/AppTableToolbar';

import { AppTablePagination } from '@/components/common/AppTablePagination';

import { Button } from '@/components/ui/button';

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';

import { aivenPaths } from '../../constants/aiven.paths';

import { getServiceTypeConfig } from './ServiceTypeBadge';

import { ServiceStatusBadge } from './ServiceStatusBadge';

import { DeleteServiceDialog } from './DeleteServiceDialog';
import { ServicePowerDialog } from './ServicePowerDialog';
import { ServicePowerMenuItems } from './ServicePowerMenuItems';
import { BulkServiceDialog } from './BulkServiceDialog';
import { ServiceNotesCell, ServiceNotesDialog, ServiceNotesIndicator } from './ServiceNotes';
import { hasServiceNotes } from '../utils/serviceNotes.utils';
import { bulkCandidates, serviceIdentity, uniqueServices, type BulkServiceAction } from '../utils/bulkServiceOperations';

import type { AivenPowerAction } from '../types/aivenServiceLifecycle.types';

import {
  formatServiceDate,
  getServiceErrorMessage,
} from '../utils/service.utils';

import type { AivenService } from '../types/aivenService.types';

// ============================================================
// TYPES
// ============================================================

interface ServiceTableProps {
  services: AivenService[];

  isLoading?: boolean;
  isFetching?: boolean;
  isError?: boolean;
  error?: unknown;

  onRefresh: () => void;

  showProject?: boolean;
  showOrganization?: boolean;
  allowDelete?: boolean;

  showToolbar?: boolean;

  enableBulkActions?: boolean;
  preferredAccountId?: string;
  externalFiltersActive?: boolean;
  onClearExternalFilters?: () => void;
}

// ============================================================
// SERVICE TYPE ICON COLORS
// ============================================================

const SERVICE_ICON_COLORS: Record<string, string> = {
  pg: 'text-blue-600 dark:text-blue-400',

  postgresql: 'text-blue-600 dark:text-blue-400',

  mysql: 'text-orange-600 dark:text-orange-400',

  kafka: 'text-violet-600 dark:text-violet-400',

  opensearch: 'text-cyan-600 dark:text-cyan-400',

  valkey: 'text-red-600 dark:text-red-400',

  redis: 'text-red-600 dark:text-red-400',
};

// ============================================================
// UTILITIES
// ============================================================

async function copyToClipboard(value: string, label: string) {
  try {
    await navigator.clipboard.writeText(value);

    toast.success(`${label} copied`);
  } catch {
    toast.error(`Unable to copy ${label.toLowerCase()}`);
  }
}

function uniqueValues(values: string[]): string[] {
  return [...new Set(values)]
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));
}

// ============================================================
// SERVICE NAME CELL
// ============================================================

function ServiceNameCell({ service, notesDisabled, onNotes }: {
  service: AivenService;
  notesDisabled: boolean;
  onNotes: () => void;
}) {
  const config = getServiceTypeConfig(service.serviceType);

  const Icon = config.icon;

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      {/* BLUE SERVICE ICON */}

      <div
        className="flex size-8 shrink-0 items-center justify-center rounded-md
          border border-blue-500/15 bg-blue-500/10"
      >
        <Icon className="size-4 text-blue-600 dark:text-blue-400" />
      </div>

      {/* SERVICE NAME AND VERSION */}

      <div className="min-w-0 space-y-0.5">
        <div className="flex min-w-0 items-center gap-0.5">
          <Link
            to={aivenPaths.serviceDetails(service.projectId, service.serviceName)}
            title={service.serviceName}
            className="text-primary block max-w-44 min-w-0 truncate text-sm font-medium hover:underline"
          >
            {service.serviceName}
          </Link>
          <ServiceNotesIndicator service={service} disabled={notesDisabled} onOpen={onNotes} />
        </div>

        <p className="text-muted-foreground text-[11px]">
          {config.label}

          {service.serviceVersion && (
            <>
              {' · '}v{service.serviceVersion}
            </>
          )}
        </p>
      </div>
    </div>
  );
}

// ============================================================
// SERVICE TYPE CELL
// ============================================================

function ServiceTypeCell({ serviceType }: { serviceType: string }) {
  const config = getServiceTypeConfig(serviceType);

  const Icon = config.icon;

  const normalizedType = serviceType?.trim().toLowerCase() || '';

  const iconColor =
    SERVICE_ICON_COLORS[normalizedType] || 'text-muted-foreground';

  return (
    <span
      className="border-border bg-muted/40 text-foreground inline-flex h-6
        items-center gap-1.5 rounded-md border px-2 text-[11px] font-medium
        whitespace-nowrap"
    >
      {/* SERVICE-SPECIFIC COLORED ICON */}

      <Icon className={`size-3.5 shrink-0 ${iconColor} `} />

      {/* NEUTRAL BADGE TEXT */}

      {config.label}
    </span>
  );
}

// ============================================================
// SERVICE ROW ACTIONS
// ============================================================

function ServiceRowActions({
  service,
  allowDelete,
  disabled,
  onDelete,
  onPower,
  onEditNotes,
}: {
  service: AivenService;
  allowDelete: boolean;
  disabled: boolean;
  onDelete: (service: AivenService) => void;
  onPower: (service: AivenService, action: AivenPowerAction) => void;
  onEditNotes: (service: AivenService) => void;
}) {
  const endpoint =
    service.host && service.port != null
      ? `${service.host}:${service.port}`
      : null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-7"
          aria-label={`Actions for ${service.serviceName}`}
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-52">
        {/* VIEW SERVICE */}

        <DropdownMenuItem asChild>
          <Link
            to={aivenPaths.serviceDetails(
              service.projectId,
              service.serviceName
            )}
          >
            <ExternalLink className="size-4" />
            View Details
          </Link>
        </DropdownMenuItem>

        {/* VIEW PROJECT */}

        <DropdownMenuItem asChild>
          <Link to={aivenPaths.projectDetails(service.projectId)}>
            <ExternalLink className="size-4" />
            View Project
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem disabled={disabled} onSelect={() => onEditNotes(service)}>
          <Pencil className="size-4 text-blue-600 dark:text-blue-400" />
          Edit Notes
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {/* COPY SERVICE NAME */}

        <DropdownMenuItem
          onClick={() => {
            void copyToClipboard(service.serviceName, 'Service name');
          }}
        >
          <Copy className="size-4" />
          Copy Service Name
        </DropdownMenuItem>

        {/* COPY PROJECT ID */}

        <DropdownMenuItem
          onClick={() => {
            void copyToClipboard(service.projectId, 'Project ID');
          }}
        >
          <Copy className="size-4" />
          Copy Project ID
        </DropdownMenuItem>

        {/* COPY HOST */}

        <DropdownMenuItem
          disabled={!service.host}
          onClick={() => {
            if (service.host) {
              void copyToClipboard(service.host, 'Host');
            }
          }}
        >
          <Copy className="size-4" />
          Copy Host
        </DropdownMenuItem>

        {/* COPY ENDPOINT */}

        <DropdownMenuItem
          disabled={!endpoint}
          onClick={() => {
            if (endpoint) {
              void copyToClipboard(endpoint, 'Endpoint');
            }
          }}
        >
          <Copy className="size-4" />
          Copy Endpoint
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <ServicePowerMenuItems
          disabled={disabled}
          onSelect={(action) => onPower(service, action)}
        />

        {/* DELETE SERVICE */}

        {allowDelete && (
          <>
            <DropdownMenuSeparator />

            <DropdownMenuItem
              disabled={disabled}
              className="text-destructive focus:bg-destructive/10
                focus:text-destructive"
              onClick={() => onDelete(service)}
            >
              <Trash2 className="size-4" />
              Delete Service
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ============================================================
// INTERNAL FILTER SELECT
// ============================================================

function InternalFilterSelect({
  label,
  value,
  options,
  icon: Icon,
  onChange,
  getLabel,
}: {
  label: string;
  value: string;
  options: string[];
  icon: LucideIcon;
  onChange: (value: string) => void;
  getLabel?: (value: string) => string;
}) {
  const selectedOptionMissing = Boolean(value) && !options.includes(value);

  return (
    <div
      className={`bg-background relative flex min-w-36 items-center rounded-md
        border transition-colors ${
          value
            ? 'border-foreground/30 bg-muted/30'
            : 'hover:border-foreground/30'
        } `}
    >
      <Icon
        className="text-muted-foreground pointer-events-none absolute left-2.5
          size-3.5"
      />

      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="focus-visible:ring-ring h-8 w-full appearance-none rounded-md
          bg-transparent pr-7 pl-8 text-xs outline-none focus-visible:ring-1"
      >
        <option value="">{label}</option>

        {selectedOptionMissing && (
          <option value={value}>{getLabel ? getLabel(value) : value}</option>
        )}

        {options.map((option) => (
          <option key={option} value={option}>
            {getLabel ? getLabel(option) : option}
          </option>
        ))}
      </select>

      <ChevronDown
        className="text-muted-foreground pointer-events-none absolute right-2
          size-3.5"
      />
    </div>
  );
}

// ============================================================
// MAIN SERVICE TABLE
// ============================================================

export function ServiceTable({
  services,

  isLoading = false,
  isFetching = false,
  isError = false,
  error,

  onRefresh,

  showProject = true,
  showOrganization = false,
  allowDelete = true,

  showToolbar = true,

  enableBulkActions = false,
  preferredAccountId,
  externalFiltersActive = false,
  onClearExternalFilters,
}: ServiceTableProps) {
  // ========================================================
  // STATE
  // ========================================================

  const [search, setSearch] = useState('');

  const [typeFilter, setTypeFilter] = useState('');

  const [stateFilter, setStateFilter] = useState('');

  const [page, setPage] = useState(1);

  const [pageSize, setPageSize] = useState(10);

  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(() => new Set());
  const [bulkSelection, setBulkSelection] = useState<{
    action: BulkServiceAction;
    services: AivenService[];
  } | null>(null);

  const [deletingService, setDeletingService] = useState<AivenService | null>(
    null
  );

  const [notesSelection, setNotesSelection] = useState<{
    service: AivenService;
    editing: boolean;
  } | null>(null);

  const [powerSelection, setPowerSelection] = useState<{
    service: AivenService;
    action: AivenPowerAction;
  } | null>(null);

  // ========================================================
  // INTERNAL FILTER OPTIONS
  // ========================================================

  const serviceTypes = useMemo(() => {
    return uniqueValues(services.map((service) => service.serviceType));
  }, [services]);

  const serviceStates = useMemo(() => {
    return uniqueValues(services.map((service) => service.state || 'UNKNOWN'));
  }, [services]);

  // ========================================================
  // FILTERED SERVICES
  // ========================================================

  const filteredServices = useMemo(() => {
    // Parent page already controls filtering.

    if (!showToolbar) {
      return services;
    }

    const keyword = search.trim().toLowerCase();

    return services.filter((service) => {
      const matchesType = !typeFilter || service.serviceType === typeFilter;

      const matchesState =
        !stateFilter || (service.state || 'UNKNOWN') === stateFilter;

      const matchesSearch =
        !keyword ||
        [
          service.serviceName,

          service.notes,

          service.serviceType,

          getServiceTypeConfig(service.serviceType).label,

          service.serviceVersion,

          service.serviceTypeDescription,

          service.projectId,

          service.organizationId,

          service.plan,

          service.state,

          service.cloudName,

          service.cloudDescription,

          service.host,

          service.port?.toString(),
        ].some((value) => value?.toLowerCase().includes(keyword));

      return matchesType && matchesState && matchesSearch;
    });
  }, [services, search, typeFilter, stateFilter, showToolbar]);

  // ========================================================
  // PAGINATION
  // ========================================================

  const pageCount = Math.max(1, Math.ceil(filteredServices.length / pageSize));

  const currentPage = Math.min(page, pageCount);

  const visibleServices = useMemo(() => {
    const start = (currentPage - 1) * pageSize;

    return filteredServices.slice(start, start + pageSize);
  }, [filteredServices, currentPage, pageSize]);

  // Bulk selection is scoped to the current filter, not just the current page.
  // Snapshot the exact targets when opening confirmation.
  const allMatching = useMemo(() => uniqueServices(filteredServices), [filteredServices]);
  const selectedServices = allMatching.filter(service => selectedKeys.has(serviceIdentity(service)));
  const hasSelection = selectedKeys.size > 0;
  const bulkScope = hasSelection ? selectedServices : allMatching;
  const offCount = bulkCandidates(bulkScope, 'power-on').length;
  const runningCount = bulkCandidates(bulkScope, 'power-off').length;
  const bulkDisabled = isLoading || isFetching || isError || Boolean(bulkSelection) ||
    Boolean(deletingService) || Boolean(powerSelection) || Boolean(notesSelection);
  const rowSelectionDisabled = bulkDisabled;
  const notesDisabled = bulkDisabled;
  function openNotes(service: AivenService, editing = false) {
    if (!notesDisabled) setNotesSelection({ service, editing: editing || !hasServiceNotes(service.notes) });
  }
  function toggleRows(rows: AivenService[], checked: boolean) {
    setSelectedKeys(previous => {
      const next = new Set(previous);
      rows.forEach(service => {
        const key = serviceIdentity(service);
        if (checked) next.add(key);
        else next.delete(key);
      });
      return next;
    });
  }
  const allPageSelected = visibleServices.length > 0 && visibleServices.every(service => selectedKeys.has(serviceIdentity(service)));
  const anyPageSelected = visibleServices.some(service => selectedKeys.has(serviceIdentity(service)));
  function openBulk(action: BulkServiceAction) {
    if (bulkDisabled) return;
    const targets = bulkCandidates(bulkScope, action);
    if (!targets.length) return;
    setBulkSelection({ action, services: targets });
  }

  // ========================================================
  // FILTER STATE
  // ========================================================

  const hasInternalFilters =
    showToolbar && Boolean(search.trim() || typeFilter || stateFilter);

  const hasFilters = externalFiltersActive || hasInternalFilters;

  function clearFilters() {
    setSelectedKeys(new Set());
    setSearch('');

    setTypeFilter('');

    setStateFilter('');

    setPage(1);

    onClearExternalFilters?.();
  }

  // ========================================================
  // TABLE COLUMNS
  // ========================================================

  const columns: AppTableColumn<AivenService>[] = [
    // SERVICE NAME — BLUE ICON

    {
      id: 'serviceName',

      header: 'Service Name',

      cell: (service) => <ServiceNameCell service={service} notesDisabled={notesDisabled}
        onNotes={() => openNotes(service)} />,
    },

    {
      id: 'notes',
      header: 'Notes',
      headerClassName: 'min-w-44',
      className: 'max-w-44',
      cell: (service) => <ServiceNotesCell service={service} disabled={notesDisabled}
        onOpen={() => openNotes(service)} />,
    },

    // SERVICE TYPE — COLORED ICON BADGE

    {
      id: 'serviceType',

      header: 'Type',

      cell: (service) => <ServiceTypeCell serviceType={service.serviceType} />,
    },
  ];

  if (enableBulkActions) {
    columns.unshift({
      id: 'selection',
      headerClassName: 'w-10',
      className: 'w-10',
      align: 'center',
      header: (
        <input type="checkbox"
          aria-label="Select all services on this page"
          title="Select this page"
          className="size-4 accent-primary cursor-pointer"
          checked={allPageSelected}
          ref={element => { if (element) element.indeterminate = anyPageSelected && !allPageSelected; }}
          disabled={rowSelectionDisabled || !visibleServices.length}
          onChange={event => toggleRows(visibleServices, event.target.checked)} />
      ),
      cell: service => (
        <input type="checkbox"
          aria-label={`Select ${service.serviceName} in ${service.projectId}`}
          className="size-4 accent-primary cursor-pointer"
          checked={selectedKeys.has(serviceIdentity(service))}
          disabled={rowSelectionDisabled}
          onChange={event => toggleRows([service], event.target.checked)} />
      ),
    });
  }

  // PROJECT COLUMN

  if (showProject) {
    columns.push({
      id: 'projectId',

      header: 'Project',

      cell: (service) => (
        <Link
          to={aivenPaths.projectDetails(service.projectId)}
          title={service.projectId}
          className="text-primary block max-w-44 truncate text-xs font-medium
            hover:underline"
        >
          {service.projectId}
        </Link>
      ),
    });
  }

  // ORGANIZATION COLUMN

  if (showOrganization) {
    columns.push({
      id: 'organizationId',

      header: 'Organization',

      cell: (service) => (
        <Link
          to={aivenPaths.organizationDetails(service.organizationId)}
          title={service.organizationId}
          className="text-primary block max-w-44 truncate text-xs font-medium
            hover:underline"
        >
          {service.organizationId}
        </Link>
      ),
    });
  }

  columns.push(
    // PLAN

    {
      id: 'plan',

      header: 'Plan',

      cell: (service) => (
        <span
          className="bg-muted/30 inline-flex rounded border px-1.5 py-0.5
            text-[11px] whitespace-nowrap"
        >
          {service.plan || '—'}
        </span>
      ),
    },

    // STATE

    {
      id: 'state',

      header: 'State',

      cell: (service) => <ServiceStatusBadge state={service.state} />,
    },

    // CLOUD

    {
      id: 'cloudName',

      header: 'Cloud',

      cell: (service) => (
        <span
          title={service.cloudDescription || undefined}
          className="text-muted-foreground block max-w-36 truncate text-xs"
        >
          {service.cloudName || '—'}
        </span>
      ),
    },

    // LAST SYNCHRONIZED

    {
      id: 'syncedAt',

      header: 'Last Synced',

      cell: (service) => (
        <span className="text-muted-foreground text-xs whitespace-nowrap">
          {formatServiceDate(service.syncedAt)}
        </span>
      ),
    },

    // ACTIONS

    {
      id: 'actions',

      header: 'Actions',

      cell: (service) => (
        <ServiceRowActions
          service={service}

          allowDelete={allowDelete}

          disabled={
            isError || isFetching || Boolean(deletingService) || Boolean(powerSelection) || Boolean(bulkSelection) || Boolean(notesSelection)
          }

          onEditNotes={(service) => openNotes(service, true)}
          onDelete={setDeletingService}
          onPower={(service, action) => setPowerSelection({ service, action })}
        />
      ),
    }
  );

  // ========================================================
  // RENDER
  // ========================================================

  return (
    <div className="space-y-2.5">
      {/* INTERNAL TOOLBAR */}

      {showToolbar && (
        <div className="space-y-2">
          <AppTableToolbar
            search={search}

            onSearchChange={(value) => {
              setSearch(value);

              setPage(1);
            }}

            searchPlaceholder="Search services or notes..."

            onRefresh={onRefresh}

            isRefreshing={isFetching}
          />

          {/* INTERNAL FILTER CONTROLS */}

          <div className="flex flex-wrap items-center gap-2">
            <InternalFilterSelect
              label="All Service Types"

              icon={Database}

              value={typeFilter}

              options={serviceTypes}

              getLabel={(value) => getServiceTypeConfig(value).label}

              onChange={(value) => {
                setTypeFilter(value);

                setPage(1);
              }}
            />

            <InternalFilterSelect
              label="All States"

              icon={Activity}

              value={stateFilter}

              options={serviceStates}

              onChange={(value) => {
                setStateFilter(value);

                setPage(1);
              }}
            />

            {hasInternalFilters && (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-xs"
                onClick={clearFilters}
              >
                Clear Filters
              </Button>
            )}

            <span className="text-muted-foreground ml-auto text-xs">
              {isLoading
                ? 'Loading...'
                : isError
                  ? 'Unable to load latest results'
                  : `${filteredServices.length} of ${services.length} services`}
            </span>
          </div>
        </div>
      )}

      {enableBulkActions && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card px-3 py-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <ListChecks className="size-4 text-muted-foreground" />
            <span className="font-medium tabular-nums">
              {hasSelection ? `${selectedServices.length} selected` : `${allMatching.length} matching`}
            </span>
            <Button variant="ghost" size="sm" className="h-7 text-xs" disabled={rowSelectionDisabled || !allMatching.length || selectedServices.length === allMatching.length}
              onClick={() => toggleRows(allMatching, true)}>Select all {allMatching.length}</Button>
            {hasSelection && <Button size="sm" variant="ghost" className="h-7 text-xs" disabled={rowSelectionDisabled} onClick={() => setSelectedKeys(new Set())}>
              <X className="size-3"/>Clear selection
            </Button>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-muted-foreground">{hasSelection ? 'Selected services' : 'All matching services'}</span>
            <Button size="sm" variant="outline" className="h-8 text-green-700 dark:text-green-400"
              disabled={bulkDisabled || offCount === 0} onClick={() => openBulk('power-on')}>
              <Power className="size-4"/>Power On ({offCount})
            </Button>
            <Button size="sm" variant="outline" className="h-8 text-destructive"
              disabled={bulkDisabled || runningCount === 0} onClick={() => openBulk('power-off')}>
              <PowerOff className="size-4"/>Power Off ({runningCount})
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="outline" className="h-8" disabled={bulkDisabled || !bulkScope.length}>
                  More Actions <ChevronDown className="size-3.5"/>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuItem onSelect={() => openBulk('refresh-status')} className="whitespace-nowrap">
                  <RefreshCw className="size-4"/>Refresh Live State ({bulkScope.length})
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => void copyToClipboard(bulkScope.map(s => s.projectId + '/' + s.serviceName).join('\n'), 'Service names')} className="whitespace-nowrap">
                  <Copy className="size-4"/>Copy Service Names
                </DropdownMenuItem>
                <DropdownMenuItem disabled={!bulkScope.some(s => s.host && s.port != null)}
                  onSelect={() => void copyToClipboard(bulkScope.filter(s => s.host && s.port != null).map(s => s.host + ':' + s.port).join('\n'), 'Endpoints')} className="whitespace-nowrap">
                  <Copy className="size-4"/>Copy Endpoints
                </DropdownMenuItem>
                {allowDelete && <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => openBulk('remove-local')} className="text-destructive whitespace-nowrap">
                    <Trash2 className="size-4"/>Remove Local Records ({bulkScope.length})
                  </DropdownMenuItem>
                </>}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      )}

      {/* DATA TABLE */}

      <AppDataTable
        data={visibleServices}

        columns={columns}

        getRowId={(service) => service.id}

        isLoading={isLoading}

        isFetching={isFetching}

        error={
          isError
            ? {
                title: 'Unable to load services',

                message: getServiceErrorMessage(error),

                retryable: true,
              }
            : null
        }

        onRetry={onRefresh}

        emptyTitle={hasFilters ? 'No matching services' : 'No services found'}

        emptyDescription={
          hasFilters
            ? 'Try changing or clearing your filters.'
            : 'Synchronize resources to import services.'
        }

        emptyActions={
          hasFilters ? (
            <Button variant="outline" size="sm" onClick={clearFilters}>
              Clear Filters
            </Button>
          ) : undefined
        }
      />

      {/* PAGINATION */}

      {!isLoading && !isError && filteredServices.length > 0 && (
        <AppTablePagination
          page={currentPage}

          pageSize={pageSize}

          totalItems={filteredServices.length}

          onPageChange={setPage}

          onPageSizeChange={(size) => {
            setPageSize(size);

            setPage(1);
          }}
        />
      )}

      {bulkSelection && (
        <BulkServiceDialog
          action={bulkSelection.action}
          services={bulkSelection.services}
          preferredAccountId={preferredAccountId}
          onClose={completed => {
            setBulkSelection(null);
            if (completed) setSelectedKeys(new Set());
          }}
        />
      )}

      {/* POWER CONFIRMATION AND STATUS MONITORING */}

      {powerSelection && (
        <ServicePowerDialog
          key={`${powerSelection.service.id}:${powerSelection.action}`}
          service={powerSelection.service}
          action={powerSelection.action}
          onClose={() => setPowerSelection(null)}
        />
      )}

      {notesSelection && (
        <ServiceNotesDialog
          key={notesSelection.service.id}
          service={notesSelection.service}
          startEditing={notesSelection.editing}
          onClose={() => setNotesSelection(null)}
        />
      )}

      {/* DELETE DIALOG */}

      {deletingService && (
        <DeleteServiceDialog
          key={deletingService.id}

          open={true}

          service={deletingService}

          onClose={() => setDeletingService(null)}
        />
      )}
    </div>
  );
}
