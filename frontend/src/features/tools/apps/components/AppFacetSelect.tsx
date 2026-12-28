import type { AppFilterOption } from '../api/types';

type Props = {
  label: string;
  allLabel: string;
  value: string;
  options: AppFilterOption[];
  total?: number;
  onChange: (value: string) => void;
  className?: string;
};

/** Uses actual inventory options; keeps a removed selection clearable. */
export default function AppFacetSelect({label,allLabel,value,options,total,onChange,className=''}:Props){
  const missing=value!==''&&!options.some(option=>option.value===value);
  return <select
    aria-label={label}
    title={label}
    className={'h-9 min-w-0 max-w-full rounded-md border border-input bg-background px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring '+className}
    value={value}
    onChange={event=>onChange(event.target.value)}
  >
    <option value="">{allLabel}{total===undefined?'':` (${total})`}</option>
    {missing&&<option value={value}>{value} (selected)</option>}
    {options.map(option=><option key={option.value} value={option.value}>
      {option.label}{option.count===undefined?'':` (${option.count})`}
    </option>)}
  </select>;
}
