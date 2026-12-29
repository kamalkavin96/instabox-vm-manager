import { Container, Layers, HardDrive, Network, Server } from 'lucide-react';

import CompactIdentityCell from '../../components/CompactIdentityCell';
import { MachineParentLink } from '../../components/ParentReference';

type IdentityType = 'container' | 'image' | 'volume' | 'network' | 'machine';

const IDENTITY_CONFIG = {
  container: {
    icon: Container,
    color:
      'bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-900',
  },

  image: {
    icon: Layers,
    color:
      'bg-violet-50 text-violet-600 border-violet-200 dark:bg-violet-950/50 dark:text-violet-400 dark:border-violet-900',
  },

  volume: {
    icon: HardDrive,
    color:
      'bg-orange-50 text-orange-600 border-orange-200 dark:bg-orange-950/50 dark:text-orange-400 dark:border-orange-900',
  },

  network: {
    icon: Network,
    color:
      'bg-cyan-50 text-cyan-600 border-cyan-200 dark:bg-cyan-950/50 dark:text-cyan-400 dark:border-cyan-900',
  },

  machine: {
    icon: Server,
    color:
      'bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-900',
  },
};

interface Props {
  type: IdentityType;
  name?: string | null;
  id?: string | null;
  showCopy?: boolean;
}

export default function DockerIdentityCell({
  type,
  name,
  id,
  showCopy = true,
}: Readonly<Props>) {
  if (type === 'machine') return <MachineParentLink name={name} id={id} showCopy={showCopy} />;
  const config = IDENTITY_CONFIG[type];
  return <CompactIdentityCell name={name} id={id} fallbackName="Unnamed resource"
    label={type} icon={config.icon} accent={config.color} showCopy={showCopy} />;
}
