import { Stat } from '../../common/shared';
import type { CloudflareMeshNode } from '../types/mesh.types';

export function MeshStats({ nodes }: { nodes: CloudflareMeshNode[] }) {
  const activeCount = nodes.filter((n) => n.status === 'active' || n.status === 'connected').length;
  const disconnectedCount = nodes.filter((n) => n.status !== 'active' && n.status !== 'connected').length;

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <Stat label="Total Mesh Nodes" value={nodes.length} />
      <Stat label="Connected" value={activeCount} />
      <Stat label="Disconnected" value={disconnectedCount} />
    </div>
  );
}
