import { Network } from 'lucide-react';
import CompactIdentityCell from '../../components/CompactIdentityCell';
import { MachineParentLink } from '../../components/ParentReference';

interface Props {
  name?: string | null;
  id?: string | null;
  type: 'port' | 'machine';
}

export default function PortIdentityCell({ name, id, type }: Readonly<Props>) {
  if (type === 'machine') return <MachineParentLink name={name} id={id} />;
  return <CompactIdentityCell name={name} id={id} fallbackName="Unnamed Port" label="Port"
    icon={Network} accent="border-violet-200 bg-violet-50 text-violet-600 dark:border-violet-900 dark:bg-violet-950/50 dark:text-violet-400" />;
}
