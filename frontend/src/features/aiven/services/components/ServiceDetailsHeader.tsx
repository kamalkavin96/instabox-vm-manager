import { useState } from 'react';

import {
  ArrowLeft,
  RefreshCw,
  MoreHorizontal,
  Trash2,
  Copy,
  ExternalLink,
  Power,
  ChevronDown,
} from 'lucide-react';

import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import AppPageHeader from '@/components/common/AppPageHeader';

import { Button } from '@/components/ui/button';

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';

import { AIVEN_PATHS, aivenPaths } from '../../constants/aiven.paths';

import { ServiceTypeBadge, getServiceTypeConfig } from './ServiceTypeBadge';

import { ServiceStatusBadge } from './ServiceStatusBadge';

import { DeleteServiceDialog } from './DeleteServiceDialog';
import { ServicePowerDialog } from './ServicePowerDialog';
import { ServicePowerMenuItems } from './ServicePowerMenuItems';

import type { AivenPowerAction } from '../types/aivenServiceLifecycle.types';

import type { AivenService } from '../types/aivenService.types';

interface ServiceDetailsHeaderProps {
  service: AivenService;

  fetching?: boolean;

  onRefresh: () => void;
}

export default function ServiceDetailsHeader({
  service,
  fetching = false,
  onRefresh,
}: ServiceDetailsHeaderProps) {
  const navigate = useNavigate();

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [powerAction, setPowerAction] = useState<AivenPowerAction | null>(null);

  const config = getServiceTypeConfig(service.serviceType);

  const Icon = config.icon;

  async function copyValue(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);

      toast.success(`${label} copied`);
    } catch {
      toast.error(`Unable to copy ${label.toLowerCase()}`);
    }
  }

  function handleDeleted() {
    setDeleteDialogOpen(false);

    navigate(AIVEN_PATHS.SERVICES, {
      replace: true,
    });
  }

  return (
    <div className="shrink-0">
      <AppPageHeader
        title={service.serviceName}

        breadcrumb="Aiven / Services / Details"

        icon={<Icon className="size-5 text-blue-600 dark:text-blue-400" />}

        metadata={
          <div className="flex flex-wrap items-center gap-2">
            <ServiceTypeBadge serviceType={service.serviceType} />

            <ServiceStatusBadge state={service.state} />

            {service.serviceVersion && (
              <span
                className="bg-muted/30 text-muted-foreground rounded-md border
                  px-1.5 py-0.5 text-[11px]"
              >
                v{service.serviceVersion}
              </span>
            )}

            <span className="bg-border h-3 w-px" />

            <Link
              to={aivenPaths.projectDetails(service.projectId)}
              className="text-muted-foreground hover:text-primary text-xs
                hover:underline"
            >
              {service.projectId}
            </Link>

            {fetching && (
              <RefreshCw className="text-muted-foreground size-3 animate-spin" />
            )}
          </div>
        }

        actions={
          <div className="flex items-center gap-1.5">
            {/* BACK */}

            <Button
              variant="outline"
              size="sm"
              className="h-8"
              disabled={deleteDialogOpen || powerAction !== null}
              onClick={() => navigate(AIVEN_PATHS.SERVICES)}
            >
              <ArrowLeft className="size-3.5" />
              Back
            </Button>

            {/* REFRESH */}

            <Button
              variant="outline"
              size="icon"
              className="size-8"
              title="Refresh service"
              aria-label="Refresh service"
              disabled={fetching || deleteDialogOpen || powerAction !== null}
              onClick={onRefresh}
            >
              <RefreshCw
                className={`size-3.5 ${fetching ? 'animate-spin' : ''} `}
              />
            </Button>

            {/* POWER CONTROLS */}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8"
                  disabled={fetching || deleteDialogOpen || powerAction !== null}
                  aria-label="Service power controls"
                >
                  <Power className="size-3.5" />
                  Power
                  <ChevronDown className="size-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <ServicePowerMenuItems onSelect={setPowerAction} />
              </DropdownMenuContent>
            </DropdownMenu>

            {/* ACTION MENU */}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8"
                  aria-label="Service actions"
                  disabled={deleteDialogOpen || powerAction !== null}
                >
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem asChild>
                  <Link to={aivenPaths.projectDetails(service.projectId)}>
                    <ExternalLink className="size-4" />
                    View Project
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuItem asChild>
                  <Link
                    to={aivenPaths.organizationDetails(service.organizationId)}
                  >
                    <ExternalLink className="size-4" />
                    View Organization
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onClick={() =>
                    void copyValue(service.serviceName, 'Service name')
                  }
                >
                  <Copy className="size-4" />
                  Copy Service Name
                </DropdownMenuItem>

                <DropdownMenuItem
                  disabled={!service.host}
                  onClick={() => {
                    if (service.host) {
                      void copyValue(service.host, 'Host');
                    }
                  }}
                >
                  <Copy className="size-4" />
                  Copy Host
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  disabled={fetching}
                  className="text-destructive focus:bg-destructive/10
                    focus:text-destructive"
                  onClick={() => setDeleteDialogOpen(true)}
                >
                  <Trash2 className="size-4" />
                  Delete Service
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        }
      />

      {/* POWER CONFIRMATION AND STATUS MONITORING */}

      {powerAction && (
        <ServicePowerDialog
          key={`${service.id}:${powerAction}`}
          service={service}
          action={powerAction}
          onClose={() => setPowerAction(null)}
        />
      )}

      {/* DELETE CONFIRMATION */}

      {deleteDialogOpen && (
        <DeleteServiceDialog
          key={service.id}
          open={true}
          service={service}
          onClose={() => setDeleteDialogOpen(false)}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  );
}
