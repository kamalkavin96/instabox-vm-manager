import {
  Activity, Eye, FileText, FolderOpen, LayoutDashboard, Link2, MoreHorizontal, Pencil, Play, Pause, RotateCw,
  Square, Tag, Terminal, Trash2, Unlink, XCircle, List, Settings2,
  type LucideIcon,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type {
  DockerContainer, DockerImage, DockerNetwork, DockerVolume, DockerResource,
  DockerResourceType, DockerManagementAction, DockerManagementTarget,
} from '../types/docker.types';

type Item = { action: DockerManagementAction; label: string; icon: LucideIcon; destructive?: boolean; disabled?: boolean };

function identity(kind: DockerResourceType, resource: DockerResource): Omit<DockerManagementTarget, 'action'> {
  const common = { kind, machineId: resource.machineId ?? undefined, machineName: resource.machineName };
  switch (kind) {
    case 'containers': {
      const row = resource as DockerContainer;
      return { ...common, resourceId: row.containerId, name: row.containerName?.replace(/^\//, ''), label: row.containerName || row.containerId };
    }
    case 'images': {
      const row = resource as DockerImage;
      return { ...common, resourceId: row.imageId, repository: row.repository, tag: row.tag,
        label: row.repository && row.repository !== '<none>' ? `${row.repository}:${row.tag || 'latest'}` : row.imageId };
    }
    case 'networks': {
      const row = resource as DockerNetwork;
      return { ...common, resourceId: row.networkId, name: row.networkName || row.name, label: row.networkName || row.name || row.networkId };
    }
    case 'volumes': {
      const row = resource as DockerVolume;
      return { ...common, resourceId: row.volumeName || row.name, name: row.volumeName || row.name, label: row.volumeName || row.name };
    }
  }
}

export default function DockerRowActions({ kind, resource, onAction }: Readonly<{
  kind: DockerResourceType; resource: DockerResource; onAction: (target: DockerManagementTarget) => void;
}>) {
  const target = identity(kind, resource);
  const disabled = !target.machineId || !target.resourceId;
  const protectedNetwork = kind === 'networks' &&
    (['bridge', 'host', 'none', 'ingress', 'docker_gwbridge'].includes(target.name ?? '') || Boolean((resource as DockerNetwork).ingress));
  const state = kind === 'containers' ? (resource as DockerContainer).state?.toLowerCase() : undefined;
  const running = state === 'running';
  const paused = state === 'paused';
  const editing: Item | undefined = kind === 'containers'
    ? { action: 'rename', label: 'Rename container', icon: Pencil }
    : kind === 'images' ? { action: 'tag', label: 'Add image tag', icon: Tag }
    : kind === 'networks' ? { action: 'connect', label: 'Connect container', icon: Link2, disabled: protectedNetwork }
    : undefined;
  let more: Item[];
  if (kind === 'containers') {
    more = [
      { action: 'start', label: 'Start', icon: Play, disabled: running || paused },
      { action: 'stop', label: 'Stop', icon: Square, disabled: !running && state !== 'restarting' },
      { action: 'restart', label: 'Restart', icon: RotateCw, disabled: paused },
      { action: 'pause', label: 'Pause', icon: Pause, disabled: !running },
      { action: 'unpause', label: 'Resume', icon: Play, disabled: !paused },
      { action: 'kill', label: 'Kill', icon: XCircle, destructive: true, disabled: !running },
      { action: 'update', label: 'Edit runtime limits', icon: Settings2 },
      { action: 'logs', label: 'Live logs', icon: FileText },
      { action: 'terminal', label: 'Open container terminal', icon: Terminal, disabled: !running },
      { action: 'stats', label: 'Live statistics', icon: Activity, disabled: !running },
      { action: 'files', label: 'Browse files', icon: FolderOpen, disabled: !running },
      { action: 'top', label: 'Processes', icon: List, disabled: !running },
    ];
  } else if (kind === 'images') {
    more = [{ action: 'untag', label: 'Remove tag', icon: Tag, destructive: true }];
  } else if (kind === 'networks') {
    more = [{ action: 'disconnect', label: 'Disconnect container', icon: Unlink, destructive: true, disabled: protectedNetwork }];
  } else more = [];
  more = [{ action: 'workspace', label: 'Resource details', icon: LayoutDashboard }, ...more];
  if (kind === 'images' || kind === 'volumes') more.push({ action: 'files', label: kind === 'images' ? 'Browse related container files' : 'Browse volume files', icon: FolderOpen });

  const open = (action: DockerManagementAction) => onAction({ ...target, action });
  function iconButton(item: Item) {
    const Icon = item.icon;
    return (
      <Tooltip key={item.action}>
        <TooltipTrigger asChild>
          <Button type="button" size="icon" variant="ghost" className={`size-7 ${item.destructive ? 'text-destructive hover:text-destructive' : 'text-primary'}`}
            aria-label={item.label} disabled={disabled || item.disabled} onClick={() => open(item.action)}>
            <Icon className="size-3.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{item.label}</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <div className="flex items-center justify-end gap-1 whitespace-nowrap">
      {iconButton({ action: 'workspace', label: 'Resource details', icon: LayoutDashboard })}
      {(kind === 'containers' || kind === 'volumes') && iconButton({ action: 'files', label: 'Browse files', icon: FolderOpen, disabled: kind === 'containers' && !running })}
      {kind === 'containers' && iconButton({ action: 'logs', label: 'Live logs', icon: FileText })}
      {kind === 'containers' && iconButton({ action: 'terminal', label: 'Open container terminal', icon: Terminal, disabled: !running })}
      {editing && iconButton(editing)}
      {iconButton({ action: 'delete', label: 'Delete resource', icon: Trash2, destructive: true, disabled: protectedNetwork })}
      {more.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="icon" className="size-7" disabled={disabled} aria-label="More Docker actions">
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-52 whitespace-nowrap">
            {more.map((item) => (
              <DropdownMenuItem key={item.action} disabled={item.disabled} variant={item.destructive ? 'destructive' : 'default'} onSelect={() => open(item.action)}>
                <item.icon className="size-4 shrink-0" />{item.label}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => open('inspect')}><Eye className="size-4" />Inspect</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
